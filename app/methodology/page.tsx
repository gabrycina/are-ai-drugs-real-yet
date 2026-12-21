import { BASELINE_MILESTONES } from "@/lib/derive";
import { sync } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { SITE } from "@/lib/site";
import { day } from "@/lib/view";

export const metadata = pageMetadata({ title: "How AI drugs are counted: methodology", description: "Which companies are tracked, how a drug's clinical stage is decided, what counts as designed by AI, and where every number comes from.", path: "/methodology" });

export default function Methodology() {
  return (
    <div className="prose py-10 sm:py-16">
      <h1 className="font-display text-2xl font-medium">Methodology</h1>
      <p className="mt-4 text-lg text-muted">Every number here is computed from public files by published rules. If a fact has no source, it is left blank.</p>

      <h2>Who is tracked</h2>
      <p>Companies that present AI or large-scale computation as the core of how they find or design drugs. The default view shows all of them. The cohort switch separates companies founded in 2020 or earlier, which have had at least six years to reach patients, from those founded since.</p>
      <p>Inclusion is a judgement. A company being listed does not mean its drugs were designed by AI; that is what the attribution tag is for.</p>

      <h2>How a stage is decided</h2>
      <ul>
        <li>An asset&rsquo;s stage is the most advanced phase among its registered trials that have <strong>started</strong>. Trials that are withdrawn or not yet recruiting do not count.</li>
        <li><strong>Approved</strong> requires an FDA application on record at openFDA, matched by exact drug name and held by the company or its named partner. Approvals only outside the US are not yet counted.</li>
        <li><strong>Discontinued</strong> requires a published source saying development ended. A terminated trial alone is not enough.</li>
        <li>A company&rsquo;s highest stage ignores discontinued assets. A company with no registered trial shows as Preclinical, which can also mean its work is undisclosed.</li>
        <li>Out-licensed drugs stay with the company that originated them, with the partner named.</li>
      </ul>

      <h2 id="attribution">AI attribution</h2>
      <table>
          <tbody>
            <tr><th>De Novo / Generative AI</th><td>The molecule itself was proposed by a generative model, then optimised.</td></tr>
            <tr><th>AI-Assisted / Physics+ML</th><td>People designed the molecule with material help from simulation or machine-learning predictions.</td></tr>
            <tr><th>AI Target-ID / Repurposed</th><td>AI chose the target, disease or patients. The molecule was found conventionally or already existed.</td></tr>
            <tr><th>In-Licensed / Acquired</th><td>The molecule came from another organisation. AI may guide development, but did not create it.</td></tr>
          </tbody>
        </table>
      <p>No registry records how a drug was designed, so this tag is always a human judgement. Tags marked <strong>provisional</strong> are the company&rsquo;s usual approach applied as a default and have not been checked drug by drug.</p>

      <h2 id="film">The opening film</h2>
      <p>Nothing in it is invented. The protein is FGFR2 with lirafugratinib bound to it, from the published crystal structure <a className="link" href="https://www.rcsb.org/structure/8STG">PDB 8STG</a> (<a className="link" href="https://doi.org/10.1158/2159-8290.CD-23-0475">Cancer Discovery</a>). The drifting molecules are 21 other tracked drugs whose 3D shapes are in <a className="link" href="https://pubchem.ncbi.nlm.nih.gov">PubChem</a>; each appears many times. Colour, light and the route into the pocket are ours.</p>
      <p>Lirafugratinib comes from an AI-first company, but AI did not design it. Its <a className="link" href="https://pubmed.ncbi.nlm.nih.gov/38300868/">discovery paper</a> credits people working from long physics simulations of the protein, and does not mention machine learning.</p>

      <h2>Funding</h2>
      <p>A figure appears only with a source and date, and reflects what that source says. Sources count differently: some are rounded, some leave out IPO proceeds, some come from data aggregators. The total adds up only the companies with a sourced figure, so it understates the field.</p>

      <h2>Verification levels</h2>
      <ul>
        <li><strong>API-Verified:</strong> linked to at least one trial that the daily sync re-reads from ClinicalTrials.gov.</li>
        <li><strong>Curated Receipt:</strong> backed by a published source, with no registry record found.</li>
      </ul>

      <h2 id="baseline">The pharma baseline</h2>
      <p>New drugs commonly take around 10 to 13 years from discovery to approval. The optional overlay marks where a typical programme would be at each company&rsquo;s age, using these rounded assumptions:</p>
      <table>
          <thead><tr><th>Stage</th><th>Years from start</th></tr></thead>
          <tbody>{BASELINE_MILESTONES.map((m) => <tr key={m.stage}><td>{m.stage}</td><td className="num">{m.years}</td></tr>)}</tbody>
        </table>
      <p>Read it as context, not a score. It describes programmes that succeed, while most do not. Companies often start their first drug years after founding, or license one that is already part-way there.</p>

      <h2>What updates by itself</h2>
      <p>Twice a day a script re-reads every tracked trial and checks openFDA. Changes in phase, status or completion date are committed to the public repository and listed under Clinical moves. New trials that might belong to a tracked company go to a review queue and are never published automatically.</p>
      <p>Company status, funding, discontinuations and attribution are maintained by hand and can lag.</p>

      <h2 id="cite">Cite or reuse</h2>
      <p>The data is free to use, including commercially, under <a className="link" href={SITE.licenseUrl}>{SITE.license}</a>, with a link back here. Files: <a className="link" href="/export/companies.csv" download>companies</a>, <a className="link" href="/export/assets.csv" download>drugs</a>, <a className="link" href="/export/dataset.json" download>everything as JSON</a>.</p>
      <p>Suggested citation: {SITE.name} ({sync.last_synced_at.slice(0, 4)}). {SITE.url.replace("https://", "")}. Data synced {day(sync.last_synced_at)}.</p>

      <h2>Privacy</h2>
      <p>Visits, clicks and shares are counted with <a className="link" href="https://posthog.com">PostHog</a>, on servers in the EU. It sets no cookies and stores nothing on your device.</p>

      <h2>Corrections</h2>
      <p>Use <strong>Dispute</strong> on any company with a trial ID or official link, or reply to <a className="link" href={SITE.x}>{SITE.handle}</a> on X. Accepted corrections are visible in the <a className="link" href={`${SITE.repo}/commits/main/data`}>edit history</a>.</p>
    </div>
  );
}
