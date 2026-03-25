import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const SYSTEM_PROMPT = `You are a sales call analyst for Jason Cooperson's AI implementation business. You analyze sales call transcripts and extract structured data.

Jason runs two tiers:
- **Tier 1 — Group Coaching** ($3-4K / 90 days): For pre-revenue creators who want first clients, learning content creation
- **Tier 2 — 1-on-1 DFY Implementation** ($7-10K / 90 days): For business owners making $15K+/mo who want AI automation, systems, fulfillment built for them

Call outcomes to classify:
- **Customer**: Prospect said yes and committed to payment (verbal or actual)
- **BAMFAM**: Call went well, prospect needs time/info before deciding. Another meeting or action item scheduled (Book A Meeting From A Meeting)
- **No offer made**: Prospect doesn't fit either tier or no offer was presented (wrong niche, too early, wrong geography, unqualified)
- **No deal**: Prospect was qualified and received an offer but declined
- **No show**: Prospect didn't show up to the call (transcript will be very short or empty)
- **REFUND**: Customer who previously closed but later refunded/cancelled

You must return ONLY valid JSON. No markdown, no commentary, no code fences.`;

const USER_PROMPT_TEMPLATE = `Analyze this sales call transcript and return a JSON object with exactly these fields:

{
  "prospect_name": "Full name of the prospect (not Jason)",
  "call_date": "YYYY-MM-DD format",
  "duration_minutes": estimated call length in minutes (from timestamps),
  "outcome": "Customer | BAMFAM | No offer made | No deal | No show | REFUND",
  "tier": 1 or 2 or null (which tier was pitched/sold),
  "price_discussed": dollar amount discussed or null,
  "price_closed": total deal value they agreed to pay or null (full contract amount),
  "cash_collected": dollar amount collected upfront at close or null (e.g. first installment or PIF amount — same as price_closed if PIF),
  "payment_structure": "PIF | installments | custom" or null,
  "prospect_revenue": "their current monthly revenue if mentioned, as a string",
  "niche": "their business niche/industry",
  "location": "their location if mentioned",
  "pain_points": ["list", "of", "main", "pain", "points"],
  "objections_raised": ["list", "of", "objections", "they", "brought", "up"],
  "guarantee_discussed": "what guarantee Jason offered, if any",
  "next_steps": ["list", "of", "action", "items", "after", "the", "call"],
  "call_quality_score": 1-10 (how well the call went for Jason),
  "lead_source": "Skool | IG | YouTube | Referral | Direct | Unknown" (ManyChat counts as IG),
  "key_quotes": ["1-2 notable quotes from the prospect that reveal their mindset"],
  "summary": "2-3 sentence summary of what happened on this call",
  "recording_url": "the Fathom URL if present in the transcript, else null"
}

Here is the transcript:

TRANSCRIPT`;

export interface AnalysisResult {
  prospect_name: string;
  call_date: string;
  duration_minutes: number | null;
  outcome: string;
  tier: number | null;
  price_discussed: number | null;
  price_closed: number | null;
  cash_collected: number | null;
  payment_structure: string | null;
  prospect_revenue: string | null;
  niche: string | null;
  location: string | null;
  pain_points: string[];
  objections_raised: string[];
  guarantee_discussed: string | null;
  next_steps: string[];
  call_quality_score: number | null;
  lead_source: string | null;
  key_quotes: string[];
  summary: string;
  recording_url: string | null;
}

export async function analyzeTranscript(
  transcript: string,
  recordingUrl?: string
): Promise<AnalysisResult> {
  const prompt = USER_PROMPT_TEMPLATE.replace("TRANSCRIPT", transcript);

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  let text = (message.content[0] as { type: "text"; text: string }).text.trim();

  // Strip markdown code fences if present
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  }

  const result: AnalysisResult = JSON.parse(text);

  // Merge recording URL if not extracted from transcript
  if (recordingUrl && !result.recording_url) {
    result.recording_url = recordingUrl;
  }

  return result;
}
