import React, { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, FileWarning } from "lucide-react";
import type { ErrorDetail } from "../types";

interface Props {
  error: ErrorDetail;
}

export const ErrorAlertCard: React.FC<Props> = ({ error }) => {
  const [showRaw, setShowRaw] = useState(false);

  return (
    <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-rose-200">Kompilasi Gagal</h4>
          <p className="mt-1 text-sm text-rose-100/90">{error.reason}</p>

          {(error.file || error.line !== null) && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-950/60 px-3 py-1.5 text-xs text-rose-200">
              <FileWarning className="h-3.5 w-3.5" />
              <span>
                {error.file ?? "File tidak teridentifikasi"}
                {error.line !== null ? ` : baris ${error.line}` : ""}
              </span>
            </div>
          )}

          {error.raw_log && (
            <div className="mt-3">
              <button
                onClick={() => setShowRaw((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-300 hover:text-rose-200"
              >
                {showRaw ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" /> Sembunyikan raw stderr
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" /> Lihat raw stderr
                  </>
                )}
              </button>

              {showRaw && (
                <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-zinc-950/90 p-3 font-mono text-xs text-rose-200/80">
                  {error.raw_log}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
