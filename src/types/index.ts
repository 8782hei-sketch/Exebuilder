export interface EnvStatus {
  python_available: boolean;
  python_version: string | null;
  node_available: boolean;
  node_version: string | null;
}

export interface ProjectAnalysis {
  project_dir: string;
  project_name: string;
  language: "python" | "node" | "unknown";
  entry_point: string | null;
  available_files: string[];
  has_requirements_txt: boolean;
  has_pyproject_toml: boolean;
  has_package_json: boolean;
  is_temp_extract: boolean;
}

export interface BuildProgress {
  stream: "stdout" | "stderr" | "system";
  line: string;
  timestamp: number;
}

export interface ErrorDetail {
  file: string | null;
  line: number | null;
  reason: string;
  raw_log: string;
}

export interface BuildResult {
  success: boolean;
  output_path: string | null;
  error: ErrorDetail | null;
}
