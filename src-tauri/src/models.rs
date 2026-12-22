use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EnvStatus {
    pub python_available: bool,
    pub python_version: Option<String>,
    pub node_available: bool,
    pub node_version: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ProjectAnalysis {
    pub project_dir: String,
    pub project_name: String,
    pub language: String,
    pub entry_point: Option<String>,
    pub available_files: Vec<String>,
    pub has_requirements_txt: bool,
    pub has_pyproject_toml: bool,
    pub has_package_json: bool,
    pub is_temp_extract: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct BuildProgress {
    pub stream: String,
    pub line: String,
    pub timestamp: u64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ErrorDetail {
    pub file: Option<String>,
    pub line: Option<u32>,
    pub reason: String,
    pub raw_log: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct BuildResult {
    pub success: bool,
    pub output_path: Option<String>,
    pub error: Option<ErrorDetail>,
}
