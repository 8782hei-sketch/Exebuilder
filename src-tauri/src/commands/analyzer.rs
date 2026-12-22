use crate::models::ProjectAnalysis;
use std::fs::File;
use std::io;
use std::path::{Path, PathBuf};
use tempfile::tempdir;
use walkdir::WalkDir;
use zip::ZipArchive;

#[tauri::command]
pub async fn analyze_zip(zip_path: String) -> Result<ProjectAnalysis, String> {
    let zip_file = File::open(&zip_path)
        .map_err(|e| format!("Gagal membuka file ZIP '{zip_path}': {e}"))?;

    let mut archive = ZipArchive::new(zip_file)
        .map_err(|e| format!("File bukan arsip ZIP yang valid: {e}"))?;

    let temp = tempdir().map_err(|e| format!("Gagal membuat folder sementara: {e}"))?;
    let extract_root = temp.keep();

    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("Gagal membaca entri ZIP ke-{i}: {e}"))?;

        let enclosed = match entry.enclosed_name() {
            Some(path) => path.to_owned(),
            None => continue,
        };

        let out_path = extract_root.join(enclosed);

        if entry.name().ends_with('/') {
            std::fs::create_dir_all(&out_path)
                .map_err(|e| format!("Gagal membuat direktori ekstraksi: {e}"))?;
        } else {
            if let Some(parent) = out_path.parent() {
                std::fs::create_dir_all(parent)
                    .map_err(|e| format!("Gagal membuat folder induk file: {e}"))?;
            }
            let mut outfile = File::create(&out_path)
                .map_err(|e| format!("Gagal membuat file '{}': {e}", out_path.display()))?;
            io::copy(&mut entry, &mut outfile)
                .map_err(|e| format!("Gagal mengekstrak file '{}': {e}", out_path.display()))?;
        }
    }

    let project_root = resolve_single_nested_folder(&extract_root);
    let mut analysis = scan_directory(&project_root, true)?;

    if let Some(stem) = Path::new(&zip_path).file_stem().and_then(|s| s.to_str()) {
        if !stem.is_empty() {
            analysis.project_name = stem.to_string();
        }
    }

    Ok(analysis)
}

#[tauri::command]
pub async fn analyze_directory(dir_path: String) -> Result<ProjectAnalysis, String> {
    let path = PathBuf::from(&dir_path);
    if !path.exists() || !path.is_dir() {
        return Err(format!("Folder tidak ditemukan atau tidak valid: {dir_path}"));
    }

    let canonical = std::fs::canonicalize(&path).unwrap_or(path);
    scan_directory(&canonical, false)
}

fn resolve_single_nested_folder(root: &Path) -> PathBuf {
    let entries: Vec<PathBuf> = match std::fs::read_dir(root) {
        Ok(rd) => rd.filter_map(|e| e.ok().map(|x| x.path())).collect(),
        Err(_) => return root.to_path_buf(),
    };

    if entries.len() == 1 && entries[0].is_dir() {
        entries[0].clone()
    } else {
        root.to_path_buf()
    }
}

fn scan_directory(root: &Path, is_temp_extract: bool) -> Result<ProjectAnalysis, String> {
    let has_requirements_txt = root.join("requirements.txt").exists();
    let has_pyproject_toml = root.join("pyproject.toml").exists();
    let has_package_json = root.join("package.json").exists();

    let mut py_files: Vec<String> = Vec::new();
    let mut js_files: Vec<String> = Vec::new();

    for entry in WalkDir::new(root)
        .max_depth(3)
        .into_iter()
        .filter_entry(|e| {
            let name = e.file_name().to_string_lossy();
            !matches!(
                name.as_ref(),
                "node_modules" | ".venv" | "venv" | ".git" | "dist-exebuilder" | "__pycache__"
            )
        })
        .filter_map(|e| e.ok())
    {
        if !entry.file_type().is_file() {
            continue;
        }
        let path = entry.path();
        let rel = match path.strip_prefix(root) {
            Ok(r) => r.to_string_lossy().replace('\\', "/"),
            Err(_) => continue,
        };

        if rel.ends_with(".py") {
            py_files.push(rel);
        } else if rel.ends_with(".js") || rel.ends_with(".mjs") || rel.ends_with(".cjs") {
            js_files.push(rel);
        }
    }

    py_files.sort();
    js_files.sort();

    let language = if has_requirements_txt
        || has_pyproject_toml
        || (!py_files.is_empty() && !has_package_json)
    {
        "python".to_string()
    } else if has_package_json || !js_files.is_empty() {
        "node".to_string()
    } else {
        "unknown".to_string()
    };

    let (entry_point, available_files) = match language.as_str() {
        "python" => {
            let preferred = ["main.py", "app.py", "run.py"];
            let detected = preferred
                .iter()
                .find(|p| py_files.iter().any(|f| f == **p))
                .map(|s| s.to_string())
                .or_else(|| py_files.first().cloned());
            let mut all = py_files;
            all.extend(js_files);
            (detected, all)
        }
        "node" => {
            let pkg_main = if has_package_json {
                read_package_json_main(&root.join("package.json"))
            } else {
                None
            };
            let detected = pkg_main
                .or_else(|| {
                    ["index.js", "main.js", "app.js", "server.js"]
                        .iter()
                        .find(|p| js_files.iter().any(|f| f == **p))
                        .map(|s| s.to_string())
                })
                .or_else(|| js_files.first().cloned());
            let mut all = js_files;
            all.extend(py_files);
            (detected, all)
        }
        _ => (None, Vec::new()),
    };

    let project_name = root
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("app")
        .to_string();

    Ok(ProjectAnalysis {
        project_dir: root.to_string_lossy().to_string(),
        project_name,
        language,
        entry_point,
        available_files,
        has_requirements_txt,
        has_pyproject_toml,
        has_package_json,
        is_temp_extract,
    })
}

fn read_package_json_main(path: &Path) -> Option<String> {
    let content = std::fs::read_to_string(path).ok()?;
    let json: serde_json::Value = serde_json::from_str(&content).ok()?;
    json.get("main")
        .and_then(|v| v.as_str())
        .map(|s| s.trim_start_matches("./").replace('\\', "/"))
}
