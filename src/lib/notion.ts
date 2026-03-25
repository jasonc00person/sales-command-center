import { CallRecord } from "./types";

const NOTION_API_KEY = process.env.NOTION_API_KEY!;
const DATABASE_ID = process.env.NOTION_DATABASE_ID!;

const headers = {
  Authorization: `Bearer ${NOTION_API_KEY}`,
  "Notion-Version": "2022-06-28",
  "Content-Type": "application/json",
};

function extractTitle(prop: any): string {
  if (!prop?.title) return "";
  return prop.title.map((t: any) => t.plain_text ?? "").join("");
}

function extractDate(prop: any): string | null {
  if (!prop?.date?.start) return null;
  return prop.date.start;
}

function extractSelect(prop: any): string | null {
  if (!prop?.select?.name) return null;
  return prop.select.name;
}

function extractNumber(prop: any): number | null {
  if (prop?.number == null) return null;
  return prop.number;
}

function extractRichText(prop: any): string {
  if (!prop?.rich_text) return "";
  return prop.rich_text.map((t: any) => t.plain_text ?? "").join("");
}

function normalizeSource(source: string | null): string | null {
  if (source === "ManyChat") return "IG";
  return source;
}

function extractUrl(prop: any): string | null {
  if (!prop?.url) return null;
  return prop.url;
}

export async function queryAllCalls(): Promise<CallRecord[]> {
  const results: CallRecord[] = [];
  let hasMore = true;
  let startCursor: string | undefined;

  while (hasMore) {
    const body: any = { page_size: 100 };
    if (startCursor) body.start_cursor = startCursor;

    const resp = await fetch(
      `https://api.notion.com/v1/databases/${DATABASE_ID}/query`,
      { method: "POST", headers, body: JSON.stringify(body), cache: "no-store" }
    );

    if (!resp.ok) {
      throw new Error(`Notion API error: ${resp.status} ${await resp.text()}`);
    }

    const data = await resp.json();

    for (const page of data.results) {
      const props = page.properties;
      results.push({
        id: page.id,
        name: extractTitle(props.Name),
        call_date: extractDate(props["Call Date"]),
        outcome: extractSelect(props.Outcome),
        tier: extractSelect(props.Tier),
        price_discussed: extractNumber(props["Price Discussed"]),
        price_closed: extractNumber(props["Price Closed"]),
        payment_structure: extractSelect(props["Payment Structure"]),
        cash_collected: extractNumber(props["Cash Collected"]),
        prospect_revenue: extractRichText(props["Prospect Revenue"]),
        niche: extractRichText(props.Niche),
        location: extractRichText(props.Location),
        lead_source: normalizeSource(extractSelect(props["Lead Source"])),
        quality_score: extractNumber(props["Quality Score"]),
        duration: extractNumber(props["Duration (min)"]),
        guarantee: extractRichText(props.Guarantee),
        recording_url: extractUrl(props["Recording URL"]),
        summary: extractRichText(props.Summary),
      });
    }

    hasMore = data.has_more ?? false;
    startCursor = data.next_cursor ?? undefined;
  }

  return results;
}
