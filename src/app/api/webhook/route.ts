import { NextRequest, NextResponse } from "next/server";
import { analyzeTranscript } from "@/lib/analyze";
import { addCallToNotion } from "@/lib/notion-write";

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

    // Force the date from Fathom — never trust Claude's date
    // Try call_date first, then parse created_at, ignore anything from Claude
    let forcedDate: string | null = null;
    if (data.call_date && data.call_date !== "undefined" && /^\d{4}-\d{2}-\d{2}/.test(data.call_date)) {
      forcedDate = data.call_date.slice(0, 10);
    } else if (createdAt && createdAt.includes("T")) {
      forcedDate = createdAt.slice(0, 10);
    }
    if (forcedDate) {
      analysis.call_date = forcedDate;
    }
    console.log(`[webhook] Date: forced=${forcedDate}, call_date=${data.call_date}, created_at=${createdAt}, final=${analysis.call_date}`);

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
