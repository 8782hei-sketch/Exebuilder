use crate::models::ErrorDetail;
use regex::Regex;

pub fn parse_build_error(language: &str, raw_stderr: &str) -> ErrorDetail {
    match language.to_lowercase().as_str() {
        "python" => parse_python_error(raw_stderr),
        "node" => parse_node_error(raw_stderr),
        _ => ErrorDetail {
            file: None,
            line: None,
            reason: extract_last_non_empty_line(raw_stderr)
                .unwrap_or_else(|| "Terjadi kesalahan tidak dikenal saat kompilasi.".to_string()),
            raw_log: raw_stderr.to_string(),
        },
    }
}

fn parse_python_error(raw: &str) -> ErrorDetail {
    let file_line_re = Regex::new(r#"File "([^"]+)", line (\d+)"#).ok();
    let error_type_re = Regex::new(r"(?m)^([A-Za-z_][A-Za-z0-9_.]*Error|Exception|ERROR):\s*(.+)$").ok();

    let mut file: Option<String> = None;
    let mut line: Option<u32> = None;

    if let Some(re) = file_line_re {
        if let Some(cap) = re.captures_iter(raw).last() {
            file = cap.get(1).map(|m| m.as_str().to_string());
            line = cap.get(2).and_then(|m| m.as_str().parse::<u32>().ok());
        }
    }

    let reason = error_type_re
        .and_then(|re| re.captures_iter(raw).last())
        .map(|cap| {
            let kind = cap.get(1).map(|m| m.as_str()).unwrap_or("Error");
            let msg = cap.get(2).map(|m| m.as_str()).unwrap_or("");
            format!("{kind}: {msg}")
        })
        .or_else(|| extract_last_non_empty_line(raw))
        .unwrap_or_else(|| "Proses build Python gagal tanpa pesan error spesifik.".to_string());

    ErrorDetail {
        file,
        line,
        reason,
        raw_log: raw.to_string(),
    }
}

fn parse_node_error(raw: &str) -> ErrorDetail {
    let loc_re = Regex::new(r"([A-Za-z0-9_./\\-]+\.(?:js|mjs|cjs|ts)):(\d+):(\d+)").ok();
    let err_re = Regex::new(r"(?m)^((?:Syntax|Type|Reference|Range|URI|Eval)?Error|ERROR|npm ERR!):\s*(.+)$").ok();

    let mut file: Option<String> = None;
    let mut line: Option<u32> = None;

    if let Some(re) = loc_re {
        if let Some(cap) = re.captures(raw) {
            file = cap.get(1).map(|m| m.as_str().to_string());
            line = cap.get(2).and_then(|m| m.as_str().parse::<u32>().ok());
        }
    }

    let reason = err_re
        .and_then(|re| re.captures_iter(raw).last())
        .map(|cap| {
            let kind = cap.get(1).map(|m| m.as_str()).unwrap_or("Error");
            let msg = cap.get(2).map(|m| m.as_str()).unwrap_or("");
            format!("{kind}: {msg}")
        })
        .or_else(|| extract_last_non_empty_line(raw))
        .unwrap_or_else(|| "Proses build Node.js gagal tanpa pesan error spesifik.".to_string());

    ErrorDetail {
        file,
        line,
        reason,
        raw_log: raw.to_string(),
    }
}

fn extract_last_non_empty_line(text: &str) -> Option<String> {
    text.lines()
        .rev()
        .map(str::trim)
        .find(|l| !l.is_empty())
        .map(ToString::to_string)
}
