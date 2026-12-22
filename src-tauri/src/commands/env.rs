use crate::models::EnvStatus;
use tokio::process::Command;

async fn check_tool(cmd: &str, args: &[&str]) -> Option<String> {
    let output = Command::new(cmd).args(args).output().await.ok()?;
    if !output.status.success() {
        return None;
    }
    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
    if !stdout.is_empty() {
        Some(stdout)
    } else if !stderr.is_empty() {
        Some(stderr)
    } else {
        Some("Terinstal".to_string())
    }
}

#[tauri::command]
pub async fn check_environment() -> Result<EnvStatus, String> {
    let python_version = match check_tool("python", &["--version"]).await {
        Some(v) => Some(v),
        None => check_tool("python3", &["--version"]).await,
    };

    let node_version = check_tool("node", &["--version"]).await;

    Ok(EnvStatus {
        python_available: python_version.is_some(),
        python_version,
        node_available: node_version.is_some(),
        node_version,
    })
}
