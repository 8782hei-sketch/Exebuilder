use crate::models::{BuildProgress, BuildResult};
use crate::parsers::error_parser::parse_build_error;
use std::path::Path;
use std::process::Stdio;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn emit_log(app: &AppHandle, stream: &str, line: impl Into<String>) {
    let _ = app.emit(
        "build-log",
        BuildProgress {
            stream: stream.to_string(),
            line: line.into(),
            timestamp: now_millis(),
        },
    );
}

async fn run_streamed_command(
    app: &AppHandle,
    program: &str,
    args: &[&str],
    cwd: &Path,
) -> Result<(bool, String), String> {
    let cmd_preview = format!("$ {program} {}", args.join(" "));
    emit_log(app, "system", cmd_preview);

    let mut child = Command::new(program)
        .args(args)
        .current_dir(cwd)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Gagal menjalankan '{program}': {e}"))?;

    let stderr_buf = Arc::new(Mutex::new(String::new()));

    let stdout_task = if let Some(stdout) = child.stdout.take() {
        let app_clone = app.clone();
        Some(tokio::spawn(async move {
            let mut lines = BufReader::new(stdout).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                emit_log(&app_clone, "stdout", line);
            }
        }))
    } else {
        None
    };

    let stderr_task = if let Some(stderr) = child.stderr.take() {
        let app_clone = app.clone();
        let buf_clone = Arc::clone(&stderr_buf);
        Some(tokio::spawn(async move {
            let mut lines = BufReader::new(stderr).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                if let Ok(mut guard) = buf_clone.lock() {
                    guard.push_str(&line);
                    guard.push('\n');
                }
                emit_log(&app_clone, "stderr", line);
            }
        }))
    } else {
        None
    };

    let status = child
        .wait()
        .await
        .map_err(|e| format!("Gagal menunggu proses '{program}': {e}"))?;

    if let Some(t) = stdout_task {
        let _ = t.await;
    }
    if let Some(t) = stderr_task {
        let _ = t.await;
    }

    let captured_stderr = stderr_buf.lock().map(|g| g.clone()).unwrap_or_default();

    Ok((status.success(), captured_stderr))
}

#[tauri::command]
pub async fn start_build(
    app: AppHandle,
    project_dir: String,
    language: String,
    entry_point: String,
    app_name: String,
) -> Result<BuildResult, String> {
    let root = Path::new(&project_dir);
    if !root.exists() {
        return Err(format!("Direktori proyek tidak ditemukan: {project_dir}"));
    }

    let output_dir = root.join("dist-exebuilder");
    std::fs::create_dir_all(&output_dir)
        .map_err(|e| format!("Gagal membuat folder output dist-exebuilder: {e}"))?;

    let clean_name = app_name.trim().trim_end_matches(".exe").replace(' ', "_");
    let final_name = if clean_name.is_empty() {
        "app".to_string()
    } else {
        clean_name
    };

    emit_log(
        &app,
        "system",
        format!("Memulai build [{language}] untuk entry point '{entry_point}'..."),
    );

    match language.to_lowercase().as_str() {
        "python" => build_python(&app, root, &output_dir, &entry_point, &final_name).await,
        "node" => build_node(&app, root, &output_dir, &entry_point, &final_name).await,
        _ => Err(format!("Bahasa tidak didukung: {language}")),
    }
}

async fn build_python(
    app: &AppHandle,
    root: &Path,
    output_dir: &Path,
    entry_point: &str,
    app_name: &str,
) -> Result<BuildResult, String> {
    let venv_dir = root.join(".venv");
    if !venv_dir.exists() {
        let (ok, stderr) =
            run_streamed_command(app, "python", &["-m", "venv", ".venv"], root).await?;
        if !ok {
            return Ok(BuildResult {
                success: false,
                output_path: None,
                error: Some(parse_build_error("python", &stderr)),
            });
        }
    }

    let venv_python = if cfg!(windows) {
        venv_dir.join("Scripts").join("python.exe")
    } else {
        venv_dir.join("bin").join("python")
    };
    let venv_python_str = venv_python.to_string_lossy().to_string();

    if root.join("requirements.txt").exists() {
        let (ok, stderr) = run_streamed_command(
            app,
            &venv_python_str,
            &["-m", "pip", "install", "-r", "requirements.txt"],
            root,
        )
        .await?;
        if !ok {
            return Ok(BuildResult {
                success: false,
                output_path: None,
                error: Some(parse_build_error("python", &stderr)),
            });
        }
    }

    let (ok, stderr) = run_streamed_command(
        app,
        &venv_python_str,
        &["-m", "pip", "install", "pyinstaller"],
        root,
    )
    .await?;
    if !ok {
        return Ok(BuildResult {
            success: false,
            output_path: None,
            error: Some(parse_build_error("python", &stderr)),
        });
    }

    let dist_str = output_dir.to_string_lossy().to_string();
    let (ok, stderr) = run_streamed_command(
        app,
        &venv_python_str,
        &[
            "-m",
            "PyInstaller",
            "--onefile",
            "--name",
            app_name,
            "--distpath",
            &dist_str,
            entry_point,
        ],
        root,
    )
    .await?;

    if !ok {
        return Ok(BuildResult {
            success: false,
            output_path: None,
            error: Some(parse_build_error("python", &stderr)),
        });
    }

    let exe_path = output_dir.join(format!("{app_name}.exe"));
    emit_log(
        app,
        "system",
        format!("Build Python selesai! Output: {}", exe_path.display()),
    );

    Ok(BuildResult {
        success: true,
        output_path: Some(exe_path.to_string_lossy().to_string()),
        error: None,
    })
}

async fn build_node(
    app: &AppHandle,
    root: &Path,
    output_dir: &Path,
    entry_point: &str,
    app_name: &str,
) -> Result<BuildResult, String> {
    let npm_cmd = if cfg!(windows) { "npm.cmd" } else { "npm" };
    let npx_cmd = if cfg!(windows) { "npx.cmd" } else { "npx" };

    if root.join("package.json").exists() {
        let (ok, stderr) = run_streamed_command(app, npm_cmd, &["install"], root).await?;
        if !ok {
            return Ok(BuildResult {
                success: false,
                output_path: None,
                error: Some(parse_build_error("node", &stderr)),
            });
        }
    }

    let exe_path = output_dir.join(format!("{app_name}.exe"));
    let exe_path_str = exe_path.to_string_lossy().to_string();

    let (ok, stderr) = run_streamed_command(
        app,
        npx_cmd,
        &[
            "--yes",
            "@yao-pkg/pkg",
            entry_point,
            "--targets",
            "node18-win-x64",
            "--output",
            &exe_path_str,
        ],
        root,
    )
    .await?;

    if !ok {
        return Ok(BuildResult {
            success: false,
            output_path: None,
            error: Some(parse_build_error("node", &stderr)),
        });
    }

    emit_log(
        app,
        "system",
        format!("Build Node.js selesai! Output: {}", exe_path.display()),
    );

    Ok(BuildResult {
        success: true,
        output_path: Some(exe_path_str),
        error: None,
    })
}
