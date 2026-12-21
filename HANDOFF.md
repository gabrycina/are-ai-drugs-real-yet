# Handoff: get the data ready to launch

You are taking over a finished site, [Are AI Drugs Real Yet?](https://are-ai-drugs-real-yet.vercel.app). The code works and is tested. What stands between it and launch is the data: it is honest about what is unverified, and too much still is. Your job is to verify it.

## Why it matters

Biotech investors and founders will cite this in memos. One wrong number, once found, discredits the rest. A blank is always better than a guess: never enter a funding figure, trial ID, stage or founding year you have not read on a source page.

## Where things stand (21 December 2026)

- 62 companies, 81 drugs, 147 trials. Trial facts come from ClinicalTrials.gov and refresh daily.
- 47 companies have no source checked for founding year, headquarters or status.
- 43 companies have no sourced funding figure.
- 79 of 81 AI attribution tags are company-level defaults, marked provisional. Rentosertib and lirafugratinib were checked.
- 14 possible trial matches wait in `data/pending-discoveries.json`.

`NEEDS_REVIEW.md` has the full lists.

## What to do, in order of impact

1. **Lirafugratinib's attribution (Relay).** The headline, "One approved drug. None from generative AI.", rests on this one provisional tag. Find how the molecule was designed, then set `ai_attribution`, set `attribution_basis` to `Curated`, and add the source to `source_urls`.
2. **The other drugs at Phase 2/3 or later.** Section 4b of `NEEDS_REVIEW.md`. Same treatment.
3. **The 14 pending matches.** Use `npm run curate`. NCT07359820 is a newer lirafugratinib trial and should probably be attached.
4. **Company facts.** Put the page you used in `status_source_url`.
5. **Funding.** Prefer filings and company announcements to aggregators. Seven current figures come from CB Insights and deserve a better source.

## Questions only the owner can answer

- Does the company that invented a drug keep the credit after selling it? This decides zasocitinib (Nimbus, now Takeda), which could become the site's second approval in 2027.
- Should AbCellera be credited with bamlanivimab, which had emergency authorisation but never full approval?

## How to work

The README covers commands. Use `npm run curate` where it has a command and edit `data/*.json` for the rest, then run `npm run validate-data && npm test`. Open a pull request; merging to `main` publishes. When the owner is satisfied, set `launched: true` in `lib/site.ts` to remove the banner and allow search engines.

## Lessons from building it

- ClinicalTrials.gov's sponsor search is accent-sensitive. "Schrodinger" finds nothing, so the sync searches the real name too.
- A name match is not a company match. Entos Pharmaceuticals is not Iambic (formerly Entos), and an FDA approval for a common ingredient is not a tracked company's approval. Sponsor and partner must match too.
- Partners sponsor trials of licensed drugs, so set `partner` and the sync will search by drug name.
- The registry can list a company as sponsor of a trial that a previous owner ran (Healx and Ovid's gaboxadol).
- Browser behaviour needs a browser test. Both drawer bugs passed type checks, lint and build.

## Done when

Every drug at Phase 2/3 or later has a curated attribution, the pending queue is empty, every company fact is sourced or blank, and the owner has answered the two questions.

## Opening film

`components/Film.tsx` plays `public/film/*.mp4` by scroll position. Its titles make the case for the site; answers and numbers belong to the data section. How to re-render it: `film/README.md`.
Safari needs `preload="auto"` set before it decodes a first picture; test any change there in WebKit too.
