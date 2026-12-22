import React from "react";
import { Play, Code2, FileCode2, Folder } from "lucide-react";
import type { ProjectAnalysis } from "../types";

interface Props {
  analysis: ProjectAnalysis;
  language: string;
  entryPoint: string;
  appName: string;
  building: boolean;
  onLanguageChange: (lang: string) => void;
  onEntryPointChange: (entry: string) => void;
  onAppNameChange: (name: string) => void;
  onBuild: () => void;
  onReset: () => void;
}

export const ProjectConfigCard: React.FC<Props> = ({
  analysis,
  language,
  entryPoint,
  appName,
  building,
  onLanguageChange,
  onEntryPointChange,
  onAppNameChange,
  onBuild,
  onReset,
}) => {
  const badgeColor =
    language === "python"
      ? "bg-sky-500/15 text-sky-300 ring-sky-500/30"
      : language === "node"
      ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
      : "bg-zinc-700/40 text-zinc-300 ring-zinc-600";

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-white">{analysis.project_name}</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${badgeColor}`}>
              {language === "python" ? "Python" : language === "node" ? "Node.js" : "Unknown"}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
            <Folder className="h-3.5 w-3.5" />
            <span className="max-w-xl truncate">{analysis.project_dir}</span>
          </p>
        </div>

        <button
          onClick={onReset}
          disabled={building}
          className="text-xs text-zinc-400 underline-offset-4 hover:text-white hover:underline disabled:opacity-50"
        >
          Ganti proyek
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <Code2 className="h-3.5 w-3.5 text-zinc-400" />
            Bahasa
          </label>
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            disabled={building}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-500"
          >
            <option value="python">Python (PyInstaller)</option>
            <option value="node">Node.js (@yao-pkg/pkg)</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <FileCode2 className="h-3.5 w-3.5 text-zinc-400" />
            Entry Point
          </label>
          <select
            value={entryPoint}
            onChange={(e) => onEntryPointChange(e.target.value)}
            disabled={building}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-500"
          >
            {analysis.available_files.length === 0 ? (
              <option value="">Tidak ada file ditemukan</option>
            ) : (
              analysis.available_files.map((file) => (
                <option key={file} value={file}>
                  {file}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            Nama Output (.exe)
          </label>
          <input
            type="text"
            value={appName}
            onChange={(e) => onAppNameChange(e.target.value)}
            disabled={building}
            placeholder="my-app"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2 text-xs text-zinc-400">
          {analysis.has_requirements_txt && (
            <span className="rounded bg-zinc-800 px-2 py-0.5">requirements.txt</span>
          )}
          {analysis.has_pyproject_toml && (
            <span className="rounded bg-zinc-800 px-2 py-0.5">pyproject.toml</span>
          )}
          {analysis.has_package_json && (
            <span className="rounded bg-zinc-800 px-2 py-0.5">package.json</span>
          )}
        </div>

        <button
          onClick={onBuild}
          disabled={building || !entryPoint || language === "unknown"}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          {building ? "Sedang Mengompilasi..." : "Build ke .exe"}
        </button>
      </div>
    </section>
  );
};
