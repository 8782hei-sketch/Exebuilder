import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { CheckCircle2 } from "lucide-react";
import { HeaderEnvStatus } from "./components/HeaderEnvStatus";
import { Dropzone } from "./components/Dropzone";
import { ProjectConfigCard } from "./components/ProjectConfigCard";
import { TerminalLog } from "./components/TerminalLog";
import { ErrorAlertCard } from "./components/ErrorAlertCard";
import type {
  BuildProgress,
  BuildResult,
  EnvStatus,
  ErrorDetail,
  ProjectAnalysis,
} from "./types";

export default function App() {
  const [env, setEnv] = useState<EnvStatus | null>(null);
  const [envLoading, setEnvLoading] = useState(false);

  const [analysis, setAnalysis] = useState<ProjectAnalysis | null>(null);
  const [language, setLanguage] = useState("python");
  const [entryPoint, setEntryPoint] = useState("");
  const [appName, setAppName] = useState("");

  const [busy, setBusy] = useState(false);
  const [building, setBuilding] = useState(false);
  const [logs, setLogs] = useState<BuildProgress[]>([]);
  const [errorDetail, setErrorDetail] = useState<ErrorDetail | null>(null);
  const [outputPath, setOutputPath] = useState<string | null>(null);

  const refreshEnv = useCallback(async () => {
    setEnvLoading(true);
    try {
      const status = await invoke<EnvStatus>("check_environment");
      setEnv(status);
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        {
          stream: "stderr",
          line: `Gagal mengecek environment: ${String(err)}`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setEnvLoading(false);
    }
  }, []);

  const applyAnalysis = useCallback((result: ProjectAnalysis) => {
    setAnalysis(result);
    setLanguage(result.language === "unknown" ? "python" : result.language);
    setEntryPoint(result.entry_point ?? result.available_files[0] ?? "");
    setAppName(result.project_name);
    setErrorDetail(null);
    setOutputPath(null);
  }, []);

  const handleAnalyzeZip = useCallback(
    async (zipPath: string) => {
      setBusy(true);
      setErrorDetail(null);
      setOutputPath(null);
      try {
        const result = await invoke<ProjectAnalysis>("analyze_zip", { zipPath });
        applyAnalysis(result);
      } catch (err) {
        setErrorDetail({
          file: zipPath,
          line: null,
          reason: String(err),
          raw_log: String(err),
        });
      } finally {
        setBusy(false);
      }
    },
    [applyAnalysis]
  );

  const handleAnalyzeFolder = useCallback(
    async (dirPath: string) => {
      setBusy(true);
      setErrorDetail(null);
      setOutputPath(null);
      try {
        const result = await invoke<ProjectAnalysis>("analyze_directory", { dirPath });
        applyAnalysis(result);
      } catch (err) {
        setErrorDetail({
          file: dirPath,
          line: null,
          reason: String(err),
          raw_log: String(err),
        });
      } finally {
        setBusy(false);
      }
    },
    [applyAnalysis]
  );

  useEffect(() => {
    refreshEnv();

    invoke<string | null>("get_cli_path")
      .then((cliPath) => {
        if (cliPath) {
          handleAnalyzeFolder(cliPath);
        }
      })
      .catch(() => {});

    const unlistenPromise = listen<BuildProgress>("build-log", (event) => {
      setLogs((prev) => [...prev, event.payload]);
    });

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, [refreshEnv, handleAnalyzeFolder]);

  const handleBuild = async () => {
    if (!analysis || !entryPoint) return;
    setBuilding(true);
    setErrorDetail(null);
    setOutputPath(null);
    setLogs([]);

    try {
      const result = await invoke<BuildResult>("start_build", {
        projectDir: analysis.project_dir,
        language,
        entryPoint,
        appName,
      });

      if (result.success) {
        setOutputPath(result.output_path);
      } else if (result.error) {
        setErrorDetail(result.error);
      }
    } catch (err) {
      setErrorDetail({
        file: null,
        line: null,
        reason: String(err),
        raw_log: String(err),
      });
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <HeaderEnvStatus env={env} loading={envLoading} onRefresh={refreshEnv} />

      <main className="mx-auto max-w-5xl space-y-6 p-6">
        {!analysis ? (
          <Dropzone
            busy={busy}
            onSelectZip={handleAnalyzeZip}
            onSelectFolder={handleAnalyzeFolder}
          />
        ) : (
          <ProjectConfigCard
            analysis={analysis}
            language={language}
            entryPoint={entryPoint}
            appName={appName}
            building={building}
            onLanguageChange={setLanguage}
            onEntryPointChange={setEntryPoint}
            onAppNameChange={setAppName}
            onBuild={handleBuild}
            onReset={() => {
              setAnalysis(null);
              setErrorDetail(null);
              setOutputPath(null);
            }}
          />
        )}

        {outputPath && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-emerald-200">Build Berhasil!</p>
              <p className="mt-0.5 break-all font-mono text-xs text-emerald-100/80">{outputPath}</p>
            </div>
          </div>
        )}

        {errorDetail && <ErrorAlertCard error={errorDetail} />}

        <TerminalLog logs={logs} onClear={() => setLogs([])} />
      </main>
    </div>
  );
}
