import type { LicenseActivationInput, LicenseApiAction, LicenseApiResponse, LicenseDeactivationInput } from "./types";
import { parseLicenseApiResponse } from "./utils";

export const LICENSE_SERVER_URL = "https://licenses.dennis.gt";

export type LicenseHashValidationInput = {
	licenseKeyHash: string;
	productId: string;
	instanceId: string;
	instanceUrl: string;
	appVersion: string;
};

export async function callLicenseApi(
	action: LicenseApiAction,
	input: LicenseActivationInput | LicenseDeactivationInput | LicenseHashValidationInput,
): Promise<LicenseApiResponse> {
	let response: Response;

	try {
		response = await fetch(`${LICENSE_SERVER_URL}/api/v1/licenses/${action}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(input),
			signal: AbortSignal.timeout(15_000),
		});
	} catch {
		throw new Error("Unable to reach the license server. Try again later.");
	}

	if (!response.ok) {
		if (response.status === 409) {
			throw new Error("This license is active on another installation. Deactivate it there before retrying.");
		}
		if (response.status === 401 || response.status === 403) {
			throw new Error("The license server rejected this license key.");
		}
		if (response.status >= 500) {
			throw new Error("License server is temporarily unavailable. Try again later.");
		}
		throw new Error("License server could not process this request.");
	}

	try {
		return parseLicenseApiResponse(await response.json());
	} catch {
		throw new Error("License server returned an invalid response");
	}
}
