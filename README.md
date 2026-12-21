# Are AI Drugs Real Yet?

Tracks the clinical progress of AI-first drug discovery companies. Data lives in this repository as JSON, is checked twice a day against ClinicalTrials.gov and openFDA, and every change is a commit.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
npm run validate-data  # schema, receipts and derived-stage checks (CI runs this)
npm test               # rules, checked against random input (RUNS=30000 npm test digs deeper)
npm run build && npm run test:browser   # visitor behaviour in Chrome, 320px to 1440px, with and without JavaScript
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

Schemas are in `lib/schema.ts`. Stage rules are in `lib/derive.ts`. Never edit `stage` or `highest_stage` by hand: they are computed, and CI rejects a mismatch.

## Pages

Every company has its own page at `/company/<id>`. Short links like `/?company=insilico` redirect there. Table filters live in the address, so any view can be shared.

Logos are in `public/logos/<id>.webp`, 96px square. Each comes from the company's own website, or from its last archived copy when the company was absorbed or the site is gone. A new company needs one before the checks pass.

Fonts are subsets of Instrument Sans, Source Sans 3 and IBM Plex Mono (SIL Open Font License). `public/fonts` serves the site and `assets` serves the share cards.

## Review new matches

The daily job opens an issue when it finds a trial that might belong to a tracked company. Resolve each with one command, then commit. If a command moves a stage, it also adds a dated correction to Clinical moves:

```bash
npm run curate -- attach      --asset insilico-ism3412 --nct NCT01234567
npm run curate -- add-asset   --company relay --nct NCT01234567 --name "RLY-1234"
npm run curate -- exclude     --company relay --nct NCT01234567
npm run curate -- merge       --into bpgbio-bpm31510 --from bpgbio-c31510
npm run curate -- discontinue --asset x --source https://... --reason "Company ended development"
npm run curate -- add-receipt --company x --name Y --stage "Phase 1" --indication Z --source https://... --reason "..."
```

## Deploy

1. Import the repository at [vercel.com/new](https://vercel.com/new). No build settings are needed, and the site runs without environment variables. With a custom domain, set `NEXT_PUBLIC_SITE_URL` to it so share cards and feeds use the right address. For analytics, set the two PostHog values in `.env.example` and turn on cookieless mode in the PostHog project, which otherwise drops every event.
2. In GitHub, check that Actions is enabled. The workflow itself needs no secrets.
3. If you protect `main`, allow GitHub Actions to push to it, or the daily commit will fail.
4. Run the sync once by hand: Actions, Daily sync, Run workflow. Its commit triggers a Vercel deploy.

### What starts the sync

Vercel's timer calls `/api/sync` at about 08:00 and 20:00 UTC (`vercel.json`), and that starts the Daily sync workflow. GitHub's own timer (`daily-sync.yml`) is only a backup: it did not start a single run on launch day.

The route needs two production settings in Vercel:

- `CRON_SECRET`: any long random string. Vercel sends it with each timed call, and the route refuses calls without it.
- `GITHUB_SYNC_TOKEN`: a fine-grained GitHub token for this repository only, with Actions set to read and write. **The current one expires on 21 December 2027.** After that the timed calls fail with a 502 in Vercel's logs until it is replaced.

### Being found

- Every company, drug and list has its own page, title, description and share card. `lib/pages.ts` lists them all: the sitemap and the search notices both come from it.
- After a sync that changes something, `npm run notify-search` tells Bing and the engines that share its feed. Google reads the sitemap.
- After a redesign, raise `REVISED` in `lib/pages.ts` and run `NEXT_PUBLIC_SITE_URL=https://... npm run notify-search -- --all`.

## Launch

The site is live and indexed. `NEEDS_REVIEW.md` lists what still needs a person to check. Setting `launched: false` in `lib/site.ts` brings back a "Data under review" banner and hides the site from search engines. The default cohort is set in the same file.

## License

Code: MIT. Data: CC BY 4.0. Company logos belong to their owners and only identify them. Source data: ClinicalTrials.gov and openFDA, which do not endorse this project.
