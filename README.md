<img src="public/icon-192.png" alt="QuetzalMail" width="96" />

# QuetzalMail

A self-hosted alternative to Google Workspace: **custom domain email**, **calendar, Drive, booking** and **built-in AI agents**. Built for individuals and teams who want full ownership of their email on Cloudflare, Docker, or Vercel.

**Need custom branding, multi-account management, or hands-free installation?** Check out [QuetzalMail Pro & Team licenses and setup services](https://quetzalmail.dennis.gt).

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Juvini1S/quetzalmail)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJuvini1S%2Fquetzalmail&env=CRON_SECRET&envDescription=See%20docs%2Fdeploy-vercel.md&envLink=https%3A%2F%2Fgithub.com%2FJuvini1S%2Fquetzalmail%2Fblob%2Fmain%2Fdocs%2Fdeploy-vercel.md)

## Screenshots

<table>
  <tr>
    <td align="center"><img src="screenshots/1.png" alt="Inbox" width="320"><br>Inbox</td>
    <td align="center"><img src="screenshots/2.png" alt="Manage domains" width="320"><br>Domains</td>
    <td align="center"><img src="screenshots/3.png" alt="Manage inboxes" width="320"><br>Mailboxes</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/4.png" alt="Calendar" width="320"><br>Calendar</td>
    <td align="center"><img src="screenshots/5.png" alt="Booking" width="320"><br>Booking</td>
    <td align="center"><img src="screenshots/6.png" alt="Drive" width="320"><br>Drive</td>
  </tr>
</table>

## Features

| Feature | What you get |
| --- | --- |
| Email | Personal or shared mailboxes on your domain, with access you control. Send and receive with Cloudflare Email, Resend, Amazon SES, or custom SMTP relay (Docker). |
| Routing rules | Store, forward, reject or sort incoming mail, including one rule for newsletters and promotions. |
| Calendar | Repeating events with time zones. Attendees get email invitations. |
| Booking | A public link so anyone can book a free time on your calendar. |
| Drive | Store and share files. |
| AI agents | Search mail, draft replies and manage events. Connect other AI tools over MCP (Model Context Protocol). |
| Admin | Users, API keys, webhooks, audit logs and backups. |
| Import | Mail from IMAP, Gmail Takeout, `.eml` and `.mbox`. Calendar events, contacts and Drive files from [Google Takeout](docs/import.md). |
| Databases | Cloudflare D1 (default), PostgreSQL, MySQL, Turso / libSQL or a SQLite file. Set `DATABASE_URL` to switch. Works with Supabase, Neon, PlanetScale, TiDB and more ([databases](docs/databases.md)). |
| File storage | Cloudflare R2, Backblaze B2 or AWS S3. |
| Hosting | Cloudflare Workers, one Docker container, or Vercel. |

QuetzalMail supports 34 languages: English, Português (Brasil), Português (Portugal), Español, Français, Deutsch, Italiano, Nederlands, Polski, Українська, Русский, Türkçe, 中文（简体）, 日本語, 한국어, Bahasa Indonesia, Bahasa Melayu, Tiếng Việt, ไทย, हिन्दी, বাংলা, मराठी, తెలుగు, தமிழ், ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, සිංහල, Kiswahili, Hausa, plus العربية, اردو and فارسی (right-to-left).

## Licenses & setup support

The Community edition is free and open-source under GNU AGPL-3.0. Optional commercial licenses and installation services help fund ongoing development:

- **Pro:** Custom branding, email forwarding, and multi-account seats (2 to 8 accounts).
- **Team:** Everything in Pro, unlimited accounts, shared mailboxes, and booking co-hosts (monthly, yearly, or lifetime).
- **Setup support:** Paid end-to-end deployment assistance on your VPS, Cloudflare, or Docker environment.

View plans and documentation at [quetzalmail.dennis.gt](https://quetzalmail.dennis.gt).

## Cost

You can receive and send mail for free.

| Task | Service | Price |
| --- | --- | --- |
| Receive | Cloudflare Email Routing | Free |
| Send | Resend | Free tier: 3,000 emails a month |
| Send | Amazon SES | Free tier |
| Send | Cloudflare Email Sending | Needs the $5/month Paid Workers plan |

New Amazon SES accounts start in a sandbox. Ask AWS for production access to lift it. Prices change, so check [Resend](https://resend.com/pricing), [Amazon SES](https://aws.amazon.com/ses/pricing/) and [Cloudflare](https://developers.cloudflare.com/workers/platform/pricing/).

## Deploy to Cloudflare

You need:

- A Cloudflare account with your domain on it.
- A [Cloudflare API token](https://dash.cloudflare.com/profile/api-tokens) for `CF_TOKEN` (**required**) with these permissions:
  - All accounts: Email Sending:Edit, DNS Settings:Edit, Email Routing Addresses:Edit
  - All zones: DNS Settings:Edit, Email Routing Rules:Edit, Zone Settings:Edit, DNS:Edit

Steps:

1. Click **Deploy to Cloudflare** above. Keep the app name `quetzalmail`, or the app breaks.
2. Add your `CF_TOKEN` when asked.
3. Open the app at `/setup` and create your admin account.
4. Add a domain from the same Cloudflare account.
5. Create your first mailbox and send it a test message.

Details: [Cloudflare guide](docs/deploy-cloudflare.md). Problems: [troubleshooting](docs/troubleshooting.md).

## Self-host with Docker

Runs as one container on any server, with SQLite and local files.

```bash
git clone [https://github.com/Juvini1S/quetzalmail](https://github.com/Juvini1S/quetzalmail) && cd quetzalmail
cp .env.docker.example .env.docker
docker compose up -d --build
```

Edit `.env.docker` first to set how mail is received and sent. To skip the build, use the prebuilt image: `docker compose -f docker-compose.image.yml up -d`.

Next: [self-hosting guide](docs/deploy-docker.md).

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJuvini1S%2Fquetzalmail&env=CRON_SECRET&envDescription=See%20docs%2Fdeploy-vercel.md&envLink=https%3A%2F%2Fgithub.com%2FJuvini1S%2Fquetzalmail%2Fblob%2Fmain%2Fdocs%2Fdeploy-vercel.md)

| Need | Options |
| --- | --- |
| Database | A hosted one, such as Turso from the Vercel Marketplace |
| Storage | Vercel Blob (**must be private**; check the [free limits](docs/deploy-vercel.md#storage)), AWS S3 or Backblaze B2 |
| Queues | Vercel Queues (beta) |
| Receiving mail | [Email relay Worker](deploy/cloudflare-email-relay/README.md), Resend or Amazon SES |

The Hobby plan is for non-commercial use. After deploying, add the database and storage, then start the [five-minute schedule](docs/deploy-vercel.md#five-minute-schedule). Keep the database in the same region as the functions, or [first setup](docs/deploy-vercel.md#first-setup) can take many minutes.

Next: [Vercel guide](docs/deploy-vercel.md).

## Deploy with an AI agent

Paste this into an AI agent that has terminal access (Claude Code, Codex, Cursor and similar):

```text
Install QuetzalMail for me from [https://github.com/Juvini1S/quetzalmail](https://github.com/Juvini1S/quetzalmail) on my Cloudflare account.

1. Read README.md, docs/deploy-cloudflare.md and wrangler.jsonc first.
2. Ask me for my Cloudflare account ID and two API tokens, using a secret input:
   a deploy token (for Wrangler) and a runtime token (the Worker secret CF_TOKEN).
   Never print them, commit them, or pass them as command arguments.
3. Keep the Worker name exactly "quetzalmail". Create or reuse the D1 database
   "quetzalmail", the R2 bucket "quetzalmail-raw", and the queues "quetzalmail-inbound",
   "quetzalmail-outbound" and "quetzalmail-agent".
4. Install dependencies, run `npm run deploy`, and set CF_TOKEN as a Worker secret.
   Do not run remote database migrations yourself. The /setup page does that.
5. Give me the app URL and anything I still need to do. I will open /setup, create
   the admin account and connect my domain.
```

Token permissions: [deployment guide](docs/deploy-cloudflare.md#deploy-with-an-ai-coding-agent).

## Local development

```bash
cp .dev.vars.example .dev.vars
npm install
npm run db:migrate:local
npm run dev
```

Add your Cloudflare credentials to `.dev.vars`, then open [localhost:3000](http://localhost:3000).

| Command | What it does |
| --- | --- |
| `npm run db:seed` | Load sample data (the app must be running) |
| `npm run build` | Build the Worker |
| `npm run deploy` | Build and deploy |
| `npm run lint` | Lint |

A schema change needs a migration for each database type. See [migrations](docs/databases.md#migrations).

## Documentation

### Using QuetzalMail

- [Getting started](docs/usage/getting-started.md)
- [Writing and sending email](docs/usage/email.md)
- [Organizing your mail](docs/usage/organize.md)
- [Contacts](docs/usage/contacts.md)
- [Calendar](docs/usage/calendar.md)
- [Booking pages](docs/usage/booking.md)
- [Drive](docs/usage/drive.md)
- [Account security](docs/usage/account-security.md)
- [Mail apps](docs/usage/mail-apps.md)
- [Managing people and mailboxes](docs/usage/admin-users.md)
- [Backup and restore](docs/usage/admin-backups.md)

### Setup and reference

- [Deployment and configuration](docs/deployment.md)
- [Deploying to Cloudflare](docs/deploy-cloudflare.md)
- [Self-hosting with Docker](docs/deploy-docker.md)
- [Deploying to Vercel](docs/deploy-vercel.md)
- [Databases](docs/databases.md)
- [Sending and receiving providers](docs/providers.md)
- [Cloudflare mail](docs/provider-cloudflare.md)
- [Resend](docs/provider-resend.md)
- [Amazon SES](docs/provider-ses.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Importing from Google Takeout](docs/import.md)
- [Email assistant and MCP](docs/email-assistant-and-mcp.md)
- [Spam protection](docs/spam-protection.md)
- [Promotions and subscriptions](docs/promotions.md)
- [Bounce and complaint suppression list](docs/deliverability.md)
- [DMARC aggregate reports](docs/dmarc-reports.md)
- [MTA-STS and TLS reports](docs/mta-sts.md)
- [Security notes](docs/security.md)
- [API and integrations](docs/api.md)
- [Interface languages](docs/localization.md)

## License & attribution

QuetzalMail is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](LICENSE) for the full text.

QuetzalMail is a modified fork of [Mailflare](https://github.com/hieunc229/mailflare) by `hieunc229`. Original copyright notices and a summary of modifications are documented in [NOTICE](NOTICE).
