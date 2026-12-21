# Are AI Drugs Real Yet?

Tracks the clinical progress of AI-first drug discovery companies. Data lives in this repository as JSON, is checked daily against ClinicalTrials.gov and openFDA, and every change is a commit.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
npm run validate-data  # schema, receipts and derived-stage checks (CI runs this)
npm test
npm run sync-trials    # refresh from the live APIs (about 90 seconds)
```

Add `-- --dry-run` to a sync to write nothing, or `-- --report` to regenerate `NEEDS_REVIEW.md`.

## Data

| File | Contents |
|---|---|
| `data/companies.json` | Company facts, sponsor names used for matching, funding with source |
| `data/assets.json` | Drugs, their trials, stage, attribution, receipts |
| `data/changelog.json` | Dated events shown under Clinical moves |
| `data/pending-discoveries.json` | Possible matches waiting for a human; never shown on the site |
| `data/sync-state.json` | Last sync time and counts |

Schemas are in `lib/schema.ts`. Stage rules are in `lib/derive.ts`.

## Review new matches

The daily job opens an issue when it finds a trial that might belong to a tracked company. Resolve each with one command, then commit:

```bash
npm run curate -- attach      --asset insilico-ism3412 --nct NCT01234567
npm run curate -- add-asset   --company relay --nct NCT01234567 --name "RLY-1234"
npm run curate -- exclude     --company relay --nct NCT01234567
npm run curate -- merge       --into bpgbio-bpm31510 --from bpgbio-c31510
npm run curate -- discontinue --asset x --source https://... --reason "Company ended development"
npm run curate -- add-receipt --company x --name Y --stage "Phase 1" --indication Z --source https://... --reason "..."
```

## Deploy

1. Import the repository at [vercel.com/new](https://vercel.com/new). No build settings or environment variables are needed. With a custom domain, set `NEXT_PUBLIC_SITE_URL` to it so share cards and feeds use the right address.
2. In GitHub, check that Actions is enabled. No secrets are needed: both APIs are public and the workflow uses the built-in token.
3. If you protect `main`, allow GitHub Actions to push to it, or the daily commit will fail.
4. Run the sync once by hand: Actions, Daily sync, Run workflow. Its commit triggers a Vercel deploy.

GitHub pauses scheduled workflows after 60 days without repository activity. The daily data commit normally prevents that.

## Launch

The site shows a pre-launch banner and asks search engines not to index it. Work through `NEEDS_REVIEW.md`, then set `launched: true` in `lib/site.ts`. The default cohort is set in the same file.

## License

Code: MIT. Data: CC BY 4.0. Source data: ClinicalTrials.gov and openFDA, which do not endorse this project.
