import { csvResponse } from "@/lib/csv";
import { assets } from "@/lib/data";

export const dynamic = "force-static";
export const GET = () =>
  csvResponse("assets", ["asset_id", "company_id", "name", "aliases", "indication", "therapeutic_area", "modality", "stage", "ai_attribution", "attribution_basis", "attribution_source_url", "nct_ids", "trial_status", "primary_completion_date", "partner", "verification_level", "source_urls", "last_verified_at"], assets);
