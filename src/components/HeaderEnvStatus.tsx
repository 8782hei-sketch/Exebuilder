import React from "react";
import { Terminal, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import type { EnvStatus } from "../types";

interface Props {
  env: EnvStatus | null;
  loading: boolean;
  onRefresh: () => void;
}

export const HeaderEnvStatus: React.FC<Props> = ({ env, loading, onRefresh }) => {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-900/70 px-6 py-4 backdrop-blur">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
          <Terminal className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-white">ExeBuilder</h1>
          <p className="text-xs text-zinc-400">Universal Local Build Orchestrator</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs">
          {env?.python_available ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <XCircle className="h-3.5 w-3.5 text-rose-400" />
          )}
          <span className="font-medium text-zinc-200">Python</span>
          <span className="text-zinc-500">
            {env?.python_version ? env.python_version.replace("Python ", "v") : "Tidak ada"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs">
          {env?.node_available ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <XCircle className="h-3.5 w-3.5 text-rose-400" />
          )}
          <span className="font-medium text-zinc-200">Node.js</span>
          <span className="text-zinc-500">{env?.node_version ?? "Tidak ada"}</span>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          title="Cek ulang environment"
          className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>
    </header>
  );
};
