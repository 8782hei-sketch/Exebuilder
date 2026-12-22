mod commands;
mod models;
mod parsers;

use commands::analyzer::{analyze_directory, analyze_zip};
use commands::builder::start_build;
use commands::env::check_environment;
use tauri_plugin_cli::CliExt;

#[tauri::command]
fn get_cli_path(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let matches = app
        .cli()
        .matches()
        .map_err(|e| format!("Gagal membaca argumen CLI: {e}"))?;

    if let Some(arg) = matches.args.get("path") {
        if let Some(val) = arg.value.as_str() {
            if !val.trim().is_empty() {
                return Ok(Some(val.to_string()));
            }
        }
    }

    Ok(None)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_cli::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            check_environment,
            analyze_zip,
            analyze_directory,
            start_build,
            get_cli_path
        ])
        .run(tauri::generate_context!())
        .expect("Gagal menjalankan aplikasi ExeBuilder");
}
