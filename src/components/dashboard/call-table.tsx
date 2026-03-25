"use client";

import { motion } from "framer-motion";
import { CallRecord, OUTCOME_COLORS } from "@/lib/types";
import { ExternalLink } from "lucide-react";

export function CallTable({ calls }: { calls: CallRecord[] }) {
  const sorted = [...calls].sort((a, b) => {
    if (!a.call_date) return 1;
    if (!b.call_date) return -1;
    return b.call_date.localeCompare(a.call_date);
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.0, duration: 0.4 }}
      className="rounded-xl border border-white/[0.06] glass-card overflow-hidden"
    >
      <div className="p-5 pb-0">
        <h3 className="text-[11px] font-medium uppercase tracking-[0.1em] text-zinc-500 mb-4">
          All Calls
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {[
                "Name",
                "Date",
                "Outcome",
                "Tier",
                "Cash Collected",
                "Revenue",
                "Niche",
                "Source",
                "Quality",
              ].map((h) => (
                <th
                  key={h}
                  className="text-left text-[10px] font-medium uppercase tracking-[0.1em] text-zinc-600 px-5 py-3 whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((call, i) => (
              <tr
                key={call.id}
                className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors"
              >
                <td className="px-5 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-200">
                      {call.name || "Unknown"}
                    </span>
                    {call.recording_url && (
                      <a
                        href={call.recording_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-zinc-600 hover:text-emerald-400 transition-colors"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3 whitespace-nowrap font-mono text-xs text-zinc-500 tabular-nums">
                  {call.call_date
                    ? new Date(call.call_date + "T00:00:00").toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </td>
                <td className="px-5 py-3 whitespace-nowrap">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full"
                    style={{
                      color: OUTCOME_COLORS[call.outcome ?? ""] ?? "#9ca3af",
                      background: `${OUTCOME_COLORS[call.outcome ?? ""] ?? "#9ca3af"}15`,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        background:
                          OUTCOME_COLORS[call.outcome ?? ""] ?? "#9ca3af",
                      }}
                    />
                    {call.outcome ?? "—"}
                  </span>
                </td>
                <td className="px-5 py-3 whitespace-nowrap text-xs text-zinc-500">
                  {call.tier ?? "—"}
                </td>
                <td className="px-5 py-3 whitespace-nowrap font-mono text-xs tabular-nums">
                  {call.cash_collected ? (
                    <span className="text-emerald-400">
                      ${call.cash_collected.toLocaleString()}
                    </span>
                  ) : (
                    <span className="text-zinc-700">—</span>
                  )}
                </td>
                <td className="px-5 py-3 whitespace-nowrap font-mono text-xs tabular-nums">
                  {call.price_closed ? (
                    <span className="text-emerald-400/50">
                      ${call.price_closed.toLocaleString()}
                    </span>
                  ) : (
                    <span className="text-zinc-700">—</span>
                  )}
                </td>
                <td className="px-5 py-3 max-w-[200px] truncate text-xs text-zinc-500">
                  {call.niche || "—"}
                </td>
                <td className="px-5 py-3 whitespace-nowrap text-xs text-zinc-500">
                  {call.lead_source ?? "—"}
                </td>
                <td className="px-5 py-3 whitespace-nowrap">
                  {call.quality_score != null ? (
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${(call.quality_score / 10) * 100}%`,
                            background:
                              call.quality_score >= 8
                                ? "#10b981"
                                : call.quality_score >= 6
                                ? "#f59e0b"
                                : "#ef4444",
                          }}
                        />
                      </div>
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        {call.quality_score}
                      </span>
                    </div>
                  ) : (
                    <span className="text-zinc-700">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
