import { eq } from "drizzle-orm";
import packageJson from "../../../package.json";
import { getDb } from "@/db";
import { licenseSettings } from "@/db/schema";
import { callLicenseApi } from "./client";
import { LICENSE_PRODUCT_IDS } from "./constants";
import type { LicenseApiAction, LicenseEntitlements, LicensePlan, LicenseStatus } from "./types";
import { hashLicenseKey, normalizeLicensePlan, parseFeatures } from "./utils";

const LICENSE_SETTINGS_ID = "default";
const REVALIDATE_INTERVAL_MS = 24 * 60 * 60 * 1000;
const REVALIDATE_RETRY_COOLDOWN_MS = 10 * 60 * 1000;

let pendingRevalidation: Promise<typeof licenseSettings.$inferSelect> | null = null;
let lastRevalidationFailureAt = 0;

async function getOrCreateLicenseSettings(env: CloudflareEnv) {
	const db = getDb(env);
	const [existing] = await db
		.select()
		.from(licenseSettings)
		.where(eq(licenseSettings.id, LICENSE_SETTINGS_ID))
		.limit(1);
	if (existing) return existing;

	await db
		.insert(licenseSettings)
		.values({ id: LICENSE_SETTINGS_ID, instanceId: crypto.randomUUID() })
		.onConflictDoNothing({ target: licenseSettings.id });
	const [settings] = await db
		.select()
		.from(licenseSettings)
		.where(eq(licenseSettings.id, LICENSE_SETTINGS_ID))
		.limit(1);
	if (!settings) throw new Error("Unable to initialize license settings");
	return settings;
}

async function runPeriodicRevalidation(
	env: CloudflareEnv,
	settings: typeof licenseSettings.$inferSelect,
	plan: Exclude<LicensePlan, "community">,
): Promise<typeof licenseSettings.$inferSelect> {
	if (!settings.licenseKeyHash) return settings;

	try {
		const result = await callLicenseApi("validate", {
			licenseKeyHash: settings.licenseKeyHash,
			productId: LICENSE_PRODUCT_IDS[plan],
			instanceId: settings.instanceId,
			instanceUrl: settings.instanceUrl ?? "",
			appVersion: packageJson.version,
		});

		const now = new Date();
		const db = getDb(env);
		const responsePlan = normalizeLicensePlan(result.productId, result.plan);
		const responseDoesNotMatch = (!!result.productId && responsePlan === null)
			|| (!!result.productId && responsePlan !== plan);

		if (!result.valid || result.state !== "active" || responseDoesNotMatch) {
			const nextState = result.state === "active" ? "invalid" : result.state;
			await db
				.update(licenseSettings)
				.set({ state: nextState, validatedAt: now, updatedAt: now })
				.where(eq(licenseSettings.id, LICENSE_SETTINGS_ID));
			return { ...settings, state: nextState, validatedAt: now, updatedAt: now };
		}

		const nextSeatLimit = result.seatLimit === undefined ? settings.seatLimit : result.seatLimit;
		const nextFeatures = result.features ? JSON.stringify(result.features) : settings.features;

		await db
			.update(licenseSettings)
			.set({
				state: "active",
				features: nextFeatures,
				seatLimit: nextSeatLimit,
				validatedAt: now,
				updatedAt: now,
			})
			.where(eq(licenseSettings.id, LICENSE_SETTINGS_ID));

		return {
			...settings,
			state: "active",
			features: nextFeatures,
			seatLimit: nextSeatLimit,
			validatedAt: now,
			updatedAt: now,
		};
	} catch {
		lastRevalidationFailureAt = Date.now();
		return settings;
	}
}

async function maybeRevalidateLicense(
	env: CloudflareEnv,
	settings: typeof licenseSettings.$inferSelect,
): Promise<typeof licenseSettings.$inferSelect> {
	const plan = settings.plan === "pro" || settings.plan === "team" ? settings.plan : null;
	if (settings.state !== "active" || !plan || !settings.licenseKeyHash) {
		return settings;
	}

	const lastChecked = settings.validatedAt ?? settings.activatedAt;
	const lastCheckedMs = lastChecked instanceof Date
		? lastChecked.getTime()
		: lastChecked
			? new Date(lastChecked).getTime()
			: 0;

	const nowMs = Date.now();
	if (lastCheckedMs && nowMs - lastCheckedMs < REVALIDATE_INTERVAL_MS) {
		return settings;
	}
	if (lastRevalidationFailureAt && nowMs - lastRevalidationFailureAt < REVALIDATE_RETRY_COOLDOWN_MS) {
		return settings;
	}

	if (!pendingRevalidation) {
		pendingRevalidation = runPeriodicRevalidation(env, settings, plan).finally(() => {
			pendingRevalidation = null;
		});
	}
	return pendingRevalidation;
}

function toLicenseStatus(settings: typeof licenseSettings.$inferSelect): LicenseStatus {
	const active = settings.state === "active" && (settings.plan === "pro" || settings.plan === "team");
	return {
		plan: active ? settings.plan : "community",
		state: settings.state,
		features: parseFeatures(settings.features),
		seatLimit: active && settings.plan === "pro" ? settings.seatLimit : null,
		instanceId: settings.instanceId,
		instanceUrl: settings.instanceUrl,
		active,
		activatedAt: settings.activatedAt,
		validatedAt: settings.validatedAt,
	};
}

export async function getLicenseStatus(env: CloudflareEnv): Promise<LicenseStatus> {
	const settings = await getOrCreateLicenseSettings(env);
	const refreshed = await maybeRevalidateLicense(env, settings);
	return toLicenseStatus(refreshed);
}

export async function getLicenseEntitlements(env: CloudflareEnv): Promise<LicenseEntitlements> {
	try {
		const status = await getLicenseStatus(env);
		return {
			plan: status.plan,
			canCustomizeBranding: status.active,
			canManageAccounts: status.active,
			canShareMailboxes: status.active && status.plan === "team",
			accountSeatLimit: status.seatLimit,
			canForwardEmail: status.active,
		};
	} catch {
		return { plan: "community", canCustomizeBranding: false, canManageAccounts: false, canShareMailboxes: false, accountSeatLimit: 0, canForwardEmail: false };
	}
}

async function syncLicenseWithServer(
	env: CloudflareEnv,
	action: LicenseApiAction,
	licenseKey: string,
	instanceUrl: string,
	requestedPlan?: Exclude<LicensePlan, "community">,
): Promise<LicenseStatus> {
	const settings = await getOrCreateLicenseSettings(env);
	const licenseKeyHash = licenseKey ? await hashLicenseKey(licenseKey) : null;
	if (action === "validate" && (!licenseKeyHash || settings.licenseKeyHash !== licenseKeyHash)) {
		throw new Error("This key does not match the activated license");
	}

	const expectedPlan = action === "activate"
		? requestedPlan
		: settings.plan === "pro" || settings.plan === "team"
			? settings.plan
			: null;
	if (!expectedPlan) throw new Error("Choose the license product to activate");

	const result = await callLicenseApi(
		action,
		action === "deactivate"
			? { productId: LICENSE_PRODUCT_IDS[expectedPlan], instanceId: settings.instanceId }
			: {
					licenseKey,
					productId: LICENSE_PRODUCT_IDS[expectedPlan],
					instanceId: settings.instanceId,
					instanceUrl: action === "activate" ? instanceUrl : settings.instanceUrl ?? instanceUrl,
					appVersion: packageJson.version,
				},
	);
	const now = new Date();
	const db = getDb(env);

	if (action === "deactivate") {
		if (result.state !== "deactivated") throw new Error("License server did not confirm deactivation");
		await db
			.update(licenseSettings)
			.set({
				licenseKeyHash: null,
				plan: "community",
				state: "deactivated",
				features: "[]",
				seatLimit: 1,
				validatedAt: now,
				updatedAt: now,
			})
			.where(eq(licenseSettings.id, LICENSE_SETTINGS_ID));
		return toLicenseStatus(await getOrCreateLicenseSettings(env));
	}

	const responsePlan = normalizeLicensePlan(result.productId, result.plan);
	const plan = expectedPlan;
	const responseDoesNotMatch = (!!result.productId && responsePlan === null)
		|| (!!result.productId && responsePlan !== expectedPlan);
	if (!result.valid || result.state !== "active" || responseDoesNotMatch) {
		if (action === "validate") {
			await db
				.update(licenseSettings)
				.set({ state: result.state === "active" ? "invalid" : result.state, validatedAt: now, updatedAt: now })
				.where(eq(licenseSettings.id, LICENSE_SETTINGS_ID));
		}
		throw new Error(result.state === "expired" ? "This license has expired" : "This license is not valid for this installation");
	}

	await db
		.update(licenseSettings)
		.set({
			licenseKeyHash: licenseKeyHash ?? settings.licenseKeyHash,
			instanceUrl: action === "activate" ? instanceUrl : settings.instanceUrl,
			instanceId: result.instanceId ?? settings.instanceId,
			plan,
			state: "active",
			features: JSON.stringify(result.features ?? []),
			seatLimit: result.seatLimit === undefined ? settings.seatLimit : result.seatLimit,
			activatedAt: action === "activate" ? now : settings.activatedAt,
			validatedAt: now,
			updatedAt: now,
		})
		.where(eq(licenseSettings.id, LICENSE_SETTINGS_ID));

	return toLicenseStatus(await getOrCreateLicenseSettings(env));
}

export function activateLicense(
	env: CloudflareEnv,
	licenseKey: string,
	instanceUrl: string,
	plan: Exclude<LicensePlan, "community">,
) {
	return syncLicenseWithServer(env, "activate", licenseKey, instanceUrl, plan);
}

export function validateLicense(env: CloudflareEnv, licenseKey: string, instanceUrl: string) {
	return syncLicenseWithServer(env, "validate", licenseKey, instanceUrl);
}

export function deactivateLicense(env: CloudflareEnv) {
	return syncLicenseWithServer(env, "deactivate", "", "");
}