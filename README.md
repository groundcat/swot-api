# SWoT educational-email API

A small UI and JSON API around [`jbs-swot-email`](https://www.npmjs.com/package/jbs-swot-email), which uses JetBrains' SWoT educational-domain data.

## API

All requests use `POST` JSON: `{ "email": "student@mit.edu", "hcaptchaToken": "..." }`. `hcaptchaToken` is required only if both hCaptcha environment variables are configured.

| Endpoint | Package operation | Response |
| --- | --- | --- |
| `/api/verify` | `verify(email)` | `{ valid, status }` |
| `/api/school-names` | `school_name(email)` | `{ schoolNames: string[] \| null }` |
| `/api/primary-school-name` | `school_name_primary(email)` | `{ schoolName: string \| null }` |
| `/api/lookup` | all three | `{ verification, schoolNames, primarySchoolName }` |

Statuses are `valid`, `stoplist`, `abused`, and `invalid`. School-name lookups return `null` for stoplist, abused, and invalid domains. The UI documents these behaviors and uses `/api/lookup`.

## Cloudflare Workers

1. Install dependencies with `npm install`.
2. Optionally enable hCaptcha: `wrangler secret put HCAPTCHA_SITEKEY` and `wrangler secret put HCAPTCHA_SECRET`.
3. Deploy with `npm run deploy`.

Use the same values in `.dev.vars` for local development. hCaptcha is disabled unless **both** values are present.

### Optional dataset downloads

Each deployment build runs `npm run generate:data` before the Worker is published. It generates the complete valid-domain list once from the installed SWoT package:

- `public/schools.txt` — one valid domain per line
- `public/schools.json` — every valid domain with all school names and its primary name

Set `ALLOW_DATA_DOWNLOADS=true` as a Cloudflare Worker variable or Docker environment variable to show the links in the UI and allow `/downloads/schools.txt` and `/downloads/schools.json`. It is disabled by default; the files are never generated per download request.

## Docker / Node

```sh
docker build -t swot-email-api .
docker run -p 3000:3000 -e HCAPTCHA_SITEKEY=... -e HCAPTCHA_SECRET=... -e ALLOW_DATA_DOWNLOADS=true swot-email-api
```

Omit the two environment variables to disable hCaptcha. The container serves the UI and API on port `3000`.

> The data and package are MIT-licensed; see the package and [JetBrains SWoT repository](https://github.com/JetBrains/swot) for attribution and updates.
