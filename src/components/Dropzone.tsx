import React, { useEffect, useState } from "react";
import { UploadCloud, FolderOpen } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";

interface Props {
  busy: boolean;
  onSelectZip: (path: string) => void;
  onSelectFolder: (path: string) => void;
}

export const Dropzone: React.FC<Props> = ({ busy, onSelectZip, onSelectFolder }) => {
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const win = getCurrentWebviewWindow();
    const unlistenPromise = win.onDragDropEvent((event) => {
      if (event.payload.type === "over") {
        setIsDragging(true);
      } else if (event.payload.type === "drop") {
        setIsDragging(false);
        const droppedPath = event.payload.paths?.[0];
        if (!droppedPath) return;
        if (droppedPath.toLowerCase().endsWith(".zip")) {
          onSelectZip(droppedPath);
        } else {
          onSelectFolder(droppedPath);
        }
      } else {
        setIsDragging(false);
      }
    });

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, [onSelectZip, onSelectFolder]);

  const handleBrowseZip = async () => {
    const selected = await open({
      multiple: false,
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
    });
    if (typeof selected === "string") {
      onSelectZip(selected);
    }
  };

  const handleBrowseFolder = async () => {
    const selected = await open({
      directory: true,
      multiple: false,
    });
    if (typeof selected === "string") {
      onSelectFolder(selected);
    }
  };

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition ${
        isDragging
          ? "border-emerald-400 bg-emerald-500/10"
          : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700"
      }`}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-800/80 text-emerald-400">
        <UploadCloud className="h-7 w-7" />
      </div>
      <h2 className="text-base font-medium text-white">
        Seret file <span className="text-emerald-400">.zip</span> atau folder proyek ke sini
      </h2>
      <p className="mt-1 text-sm text-zinc-400">
        ExeBuilder akan mendeteksi bahasa (Python / Node.js) dan entry point secara otomatis.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          onClick={handleBrowseZip}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          <UploadCloud className="h-4 w-4" />
          Pilih File ZIP
        </button>
        <button
          onClick={handleBrowseFolder}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50"
        >
          <FolderOpen className="h-4 w-4" />
          Pilih Folder Proyek
        </button>
      </div>
    </div>
  );
};
