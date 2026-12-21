import { csvResponse } from "@/lib/csv";
import { companies } from "@/lib/data";

export const dynamic = "force-static";
export const GET = () =>
  csvResponse("companies", ["id", "name", "founded_year", "hq_country", "status", "ticker", "status_note", "status_source_url", "highest_stage", "ai_modality_focus", "total_funding_usd", "funding_source_url", "funding_as_of", "funding_note", "website", "notes"], companies);
