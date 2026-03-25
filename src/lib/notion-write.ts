import { AnalysisResult } from "./analyze";

const NOTION_API_KEY = process.env.NOTION_API_KEY!;
const DATABASE_ID = process.env.NOTION_DATABASE_ID!;

const headers = {
  Authorization: `Bearer ${NOTION_API_KEY}`,
  "Notion-Version": "2022-06-28",
  "Content-Type": "application/json",
};

function richText(value: string) {
  if (!value) return [];
  return [{ type: "text", text: { content: value.slice(0, 2000) } }];
}

function headingBlock(text: string) {
  return {
    object: "block",
    type: "heading_2",
    heading_2: { rich_text: [{ type: "text", text: { content: text } }] },
  };
}

function bulletBlock(text: string) {
  return {
    object: "block",
    type: "bulleted_list_item",
    bulleted_list_item: {
      rich_text: [{ type: "text", text: { content: text.slice(0, 2000) } }],
    },
  };
}

function quoteBlock(text: string) {
  return {
    object: "block",
    type: "quote",
    quote: {
      rich_text: [{ type: "text", text: { content: text.slice(0, 2000) } }],
    },
  };
}

function todoBlock(text: string) {
  return {
    object: "block",
    type: "to_do",
    to_do: {
      rich_text: [{ type: "text", text: { content: text.slice(0, 2000) } }],
      checked: false,
    },
  };
}

function parseDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  // Try parsing
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().split("T")[0];
}

export async function addCallToNotion(
  analysis: AnalysisResult
): Promise<string> {
  const props: Record<string, any> = {
    Name: {
      title: [
        { text: { content: analysis.prospect_name || "Unknown" } },
      ],
    },
    Outcome: { select: { name: analysis.outcome || "No deal" } },
  };

  // Date
  const dateVal = parseDate(analysis.call_date);
  if (dateVal) {
    props["Call Date"] = { date: { start: dateVal } };
  }

  // Quality & Duration
  if (analysis.call_quality_score != null) {
    props["Quality Score"] = { number: analysis.call_quality_score };
  }
  if (analysis.duration_minutes != null) {
    props["Duration (min)"] = { number: analysis.duration_minutes };
  }

  // Summary
  if (analysis.summary) {
    props["Summary"] = { rich_text: richText(analysis.summary) };
  }

  // Tier
  if (analysis.tier === 1 || analysis.tier === 2) {
    props["Tier"] = { select: { name: `Tier ${analysis.tier}` } };
  }

  // Prices
  if (analysis.price_discussed != null) {
    props["Price Discussed"] = { number: analysis.price_discussed };
  }
  if (analysis.price_closed != null) {
    props["Price Closed"] = { number: analysis.price_closed };
  }
  if (analysis.cash_collected != null) {
    props["Cash Collected"] = { number: analysis.cash_collected };
  }

  // Payment structure
  if (analysis.payment_structure) {
    props["Payment Structure"] = {
      select: { name: analysis.payment_structure },
    };
  }

  // Text fields
  if (analysis.prospect_revenue) {
    props["Prospect Revenue"] = {
      rich_text: richText(analysis.prospect_revenue),
    };
  }
  if (analysis.niche) {
    props["Niche"] = { rich_text: richText(analysis.niche) };
  }
  if (analysis.location) {
    props["Location"] = { rich_text: richText(analysis.location) };
  }
  if (analysis.guarantee_discussed) {
    props["Guarantee"] = {
      rich_text: richText(analysis.guarantee_discussed),
    };
  }

  // Lead source
  if (analysis.lead_source) {
    props["Lead Source"] = { select: { name: analysis.lead_source } };
  }

  // Recording URL
  if (analysis.recording_url) {
    props["Recording URL"] = { url: analysis.recording_url };
  }

  // Page body blocks
  const children: any[] = [];

  if (analysis.pain_points?.length) {
    children.push(headingBlock("Pain Points"));
    analysis.pain_points.forEach((p) => children.push(bulletBlock(p)));
  }
  if (analysis.objections_raised?.length) {
    children.push(headingBlock("Objections"));
    analysis.objections_raised.forEach((o) => children.push(bulletBlock(o)));
  }
  if (analysis.key_quotes?.length) {
    children.push(headingBlock("Key Quotes"));
    analysis.key_quotes.forEach((q) => children.push(quoteBlock(q)));
  }
  if (analysis.next_steps?.length) {
    children.push(headingBlock("Next Steps"));
    analysis.next_steps.forEach((s) => children.push(todoBlock(s)));
  }

  const resp = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers,
    body: JSON.stringify({
      parent: { database_id: DATABASE_ID },
      properties: props,
      children,
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Notion API error ${resp.status}: ${err}`);
  }

  const data = await resp.json();
  return data.id;
}
