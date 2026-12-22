import React, { useEffect, useRef } from "react";
import { Terminal as TerminalIcon, Trash2 } from "lucide-react";
import type { BuildProgress } from "../types";

interface Props {
  logs: BuildProgress[];
  onClear: () => void;
}

export const TerminalLog: React.FC<Props> = ({ logs, onClear }) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/60 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
          <TerminalIcon className="h-3.5 w-3.5 text-emerald-400" />
          Log Kompilasi Real-Time
        </div>
        <button
          onClick={onClear}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Bersihkan
        </button>
      </div>

      <div className="h-64 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
        {logs.length === 0 ? (
          <p className="text-zinc-600">Menunggu perintah build...</p>
        ) : (
          logs.map((entry, idx) => (
            <div
              key={`${entry.timestamp}-${idx}`}
              className={
                entry.stream === "stderr"
                  ? "text-amber-300"
                  : entry.stream === "system"
                  ? "font-semibold text-emerald-400"
                  : "text-zinc-300"
              }
            >
              {entry.line}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </section>
  );
};
