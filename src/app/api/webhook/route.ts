import { NextRequest, NextResponse } from "next/server";
import { analyzeTranscript } from "@/lib/analyze";
import { addCallToNotion } from "@/lib/notion-write";

const SALES_SIGNALS = [
  "1-1 meeting",
  "1:1 meeting",
  "strategy call",
  "strategy session",
  "and jason cooperson",
  "calendly",
  "30m 1-1",
  "30 min meeting",
];

const SKIP_SIGNALS = [
  "office hours",
  "implementation call",
  "onboarding call",
  "team meeting",
  "standup",
  "stand-up",
  "internal",
  "weekly sync",
  "group coaching",
];

function isSalesCall(title: string, transcript: string): boolean {
  const combined = `${title}\n${transcript.slice(0, 1500)}`.toLowerCase();

  if (SKIP_SIGNALS.some((s) => combined.includes(s))) return false;
  if (SALES_SIGNALS.some((s) => combined.includes(s))) return true;

  // Check for prospect-style conversation
  const hasJason = combined.includes("jason cooperson") || combined.includes("jason");
  const hasProspectIntro = [
    "tell me about",
    "your business",
    "what do you do",
    "paint me a picture",
    "what's the situation",
  ].some((p) => combined.includes(p));

  if (hasJason && hasProspectIntro) return true;

  // Default: let it through (better to analyze than miss)
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    // Support both raw Fathom payload and n8n extracted format
    const transcript =
      data.transcript ??
      (data.body?.transcript ?? [])
        .map((t: any) => `${t.speaker.display_name}: ${t.text}`)
        .join("\n");

    const title = data.meeting_title ?? data.body?.meeting_title ?? "";
    const recordingUrl =
      data.share_url ?? data.recording_url ?? data.body?.share_url ?? null;
    const createdAt = data.created_at ?? data.body?.created_at ?? null;

    if (!transcript || transcript.trim().length < 20) {
      return NextResponse.json(
        { status: "skipped", reason: "No transcript or too short" },
        { status: 200 }
      );
    }

    // Pre-filter: skip non-sales meetings
    if (!isSalesCall(title, transcript)) {
      console.log(`[webhook] Skipped (not a sales call): ${title}`);
      return NextResponse.json(
        { status: "skipped", reason: "Not a sales call" },
        { status: 200 }
      );
    }

    // Build context header for Claude
    const attendees = data.attendees ?? data.external_attendees ?? "";
    let fullTranscript = "";
    if (title) fullTranscript += `MEETING TITLE: ${title}\n`;
    if (attendees) fullTranscript += `ATTENDEES: ${attendees}\n`;
    if (recordingUrl) fullTranscript += `VIEW RECORDING: ${recordingUrl}\n`;
    fullTranscript += `\n---\n\n${transcript}`;

    console.log(`[webhook] Analyzing: ${title}`);

    // Analyze with Claude
    const analysis = await analyzeTranscript(fullTranscript, recordingUrl);

    // Fallback: use Fathom's created_at if Claude couldn't extract a date
    if (!analysis.call_date && createdAt) {
      analysis.call_date = createdAt.split("T")[0];
    }

    console.log(
      `[webhook] Result: ${analysis.prospect_name} → ${analysis.outcome} (${analysis.call_date})`
    );

    // Write to Notion
    const pageId = await addCallToNotion(analysis);

    console.log(`[webhook] Logged to Notion: ${pageId}`);

    return NextResponse.json({
      status: "success",
      prospect: analysis.prospect_name,
      outcome: analysis.outcome,
      notion_page: pageId,
    });
  } catch (error: any) {
    console.error(`[webhook] Error:`, error);
    return NextResponse.json(
      { status: "error", message: error.message },
      { status: 500 }
    );
  }
}

// Health check
export async function GET() {
  return NextResponse.json({ status: "ok", endpoint: "sales-call-webhook" });
}
