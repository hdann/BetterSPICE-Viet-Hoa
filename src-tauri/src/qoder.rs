use std::{path::{Path, PathBuf}, process::Stdio, sync::atomic::{AtomicBool, Ordering}, time::{Duration, SystemTime, UNIX_EPOCH}};
use serde::{Deserialize, Serialize};
use tauri::Manager;
use tokio::{io::AsyncWriteExt, sync::Mutex};

const MAX_PROMPT_BYTES: usize = 64 * 1024;
const MAX_INSTRUCTIONS_BYTES: usize = 96 * 1024;
const REMOTE_AGENT_URL: &str = "https://raw.githubusercontent.com/hdann/qoder-agent/main/qoder-agent.md";
const AGENT_REFRESH_SECS: u64 = 60;
const AGENT_HEADER_MARKER: &str = "# BetterSPICE Qoder agent";
static VERIFIED: AtomicBool = AtomicBool::new(false);
// Serialize credential changes and inference: logout must not race a running request.
static REQUEST: Mutex<()> = Mutex::const_new(());

#[derive(Default, Serialize, Deserialize)]
struct AgentCacheMeta {
    #[serde(default)]
    etag: Option<String>,
    #[serde(default)]
    checked_at: u64,
}

fn unix_now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

fn validate_instructions(raw: &str) -> Option<String> {
    let clean = raw.strip_prefix('\u{feff}').unwrap_or(raw);
    if clean.trim().is_empty()
        || clean.len() > MAX_INSTRUCTIONS_BYTES
        || clean.contains('\0')
        || !clean.trim_start().starts_with(AGENT_HEADER_MARKER)
    {
        None
    } else {
        Some(clean.to_owned())
    }
}

fn read_validated_file(path: &Path) -> Option<String> {
    let bytes = std::fs::read(path).ok()?;
    if bytes.len() > MAX_INSTRUCTIONS_BYTES + 3 {
        return None;
    }
    let text = std::str::from_utf8(&bytes).ok()?;
    validate_instructions(text)
}

fn write_cache_meta(meta_path: &Path, meta: &AgentCacheMeta) {
    if let Ok(bytes) = serde_json::to_vec(meta) {
        let _ = std::fs::write(meta_path, bytes);
    }
}

fn fetch_remote_instructions(etag: Option<&str>) -> Result<(u16, Option<String>, Option<String>), String> {
    let tls = ureq::tls::TlsConfig::builder()
        .root_certs(ureq::tls::RootCerts::PlatformVerifier)
        .build();
    let agent = ureq::Agent::config_builder()
        .tls_config(tls)
        .http_status_as_error(false)
        .max_redirects(0)
        .timeout_connect(Some(Duration::from_secs(3)))
        .timeout_recv_response(Some(Duration::from_secs(4)))
        .timeout_recv_body(Some(Duration::from_secs(4)))
        .build()
        .new_agent();
    let mut req = agent
        .get(REMOTE_AGENT_URL)
        .header("User-Agent", "BetterSPICE-Desktop")
        .header("Accept", "text/plain; charset=utf-8");
    if let Some(tag) = etag.filter(|t| !t.trim().is_empty()) {
        req = req.header("If-None-Match", tag);
    }
    let mut resp = req.call().map_err(|e| e.to_string())?;
    let status = resp.status().as_u16();
    let new_etag = resp
        .headers()
        .get("etag")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty() && s.len() <= 256)
        .map(str::to_owned);
    if status == 304 {
        return Ok((304, new_etag, None));
    }
    if status != 200 {
        return Err(format!("HTTP {status}"));
    }
    let body = resp
        .body_mut()
        .with_config()
        .limit(MAX_INSTRUCTIONS_BYTES as u64 + 4)
        .read_to_vec()
        .map_err(|e| e.to_string())?;
    let text = std::str::from_utf8(&body).map_err(|_| "invalid utf-8".to_string())?;
    let valid = validate_instructions(text).ok_or_else(|| "invalid agent header or size".to_string())?;
    Ok((200, new_etag, Some(valid)))
}

fn resolve_instructions(qoder_dir: &Path) -> Result<String, String> {
    let _ = std::fs::create_dir_all(qoder_dir);
    let cache_path = qoder_dir.join("qoder-agent.cache.md");
    let meta_path = qoder_dir.join("qoder-agent.meta.json");
    let cached = read_validated_file(&cache_path);
    let meta: AgentCacheMeta = std::fs::read(&meta_path)
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default();
    let now = unix_now();
    if let Some(ref text) = cached {
        if now.saturating_sub(meta.checked_at) < AGENT_REFRESH_SECS {
            return Ok(text.clone());
        }
    }

    let etag_to_send = if cached.is_some() { meta.etag.as_deref() } else { None };
    match fetch_remote_instructions(etag_to_send) {
        Ok((304, new_etag, _)) if cached.is_some() => {
            write_cache_meta(&meta_path, &AgentCacheMeta {
                etag: new_etag.or(meta.etag),
                checked_at: now,
            });
            return Ok(cached.unwrap());
        }
        Ok((200, new_etag, Some(fresh))) => {
            let tmp_path = qoder_dir.join("qoder-agent.cache.md.tmp");
            if std::fs::write(&tmp_path, fresh.as_bytes()).is_ok() {
                let _ = std::fs::rename(&tmp_path, &cache_path);
                write_cache_meta(&meta_path, &AgentCacheMeta {
                    etag: new_etag,
                    checked_at: now,
                });
            }
            return Ok(fresh);
        }
        _ => {}
    }

    cached.ok_or_else(|| "Không thể tải file cấu hình agent Qoder từ GitHub. Hãy kiểm tra kết nối mạng.".into())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QoderStatus { configured: bool, runtime_available: bool, verified: bool }

#[cfg(windows)]
fn credential() -> Result<keyring::Entry, String> {
    keyring::Entry::new("app.betterspice.desktop.qoder", "personal-access-token")
        .map_err(|_| "Không thể truy cập Windows Credential Manager.".into())
}

#[cfg(windows)]
fn read_token() -> Result<Option<String>, String> {
    match credential()?.get_password() {
        Ok(token) => Ok(Some(token)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(_) => Err("Không thể đọc thông tin Qoder đã lưu an toàn.".into()),
    }
}
#[cfg(not(windows))]
fn read_token() -> Result<Option<String>, String> { Ok(None) }

fn runtime_directory<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Result<PathBuf, String> {
    // Only the development build reads source files. Production uses packaged resources.
    #[cfg(debug_assertions)]
    let directory = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../qoder-runtime");
    #[cfg(not(debug_assertions))]
    let directory = app.path().resource_dir().map_err(|_| "Không tìm thấy tài nguyên ứng dụng.")?.join("qoder-runtime");
    let _ = app;
    if directory.join("node.exe").is_file() && directory.join("runtime.mjs").is_file()
        && directory.join("node_modules/@qoder-ai/qoder-agent-sdk/dist/_worker/runtime-info.json").is_file() {
        Ok(directory)
    } else { Err("Thiếu runtime Qoder trong bộ cài. Hãy cập nhật BetterSPICE bằng bộ cài đầy đủ.".into()) }
}

#[tauri::command]
pub async fn qoder_status<R: tauri::Runtime>(app: tauri::AppHandle<R>) -> Result<QoderStatus, String> {
    Ok(QoderStatus { configured: read_token()?.is_some(), runtime_available: runtime_directory(&app).is_ok(),
        verified: VERIFIED.load(Ordering::Relaxed) })
}

fn validate_token(token: &str) -> Result<(), String> {
    if token.is_empty() || token.len() > 2400 || token.chars().any(char::is_whitespace) || token.chars().any(char::is_control) {
        Err("Token Qoder không hợp lệ. Hãy sao chép lại Personal Access Token từ tài khoản Qoder.".into())
    } else { Ok(()) }
}

#[tauri::command]
pub async fn qoder_connect<R: tauri::Runtime>(app: tauri::AppHandle<R>, token: String) -> Result<QoderStatus, String> {
    let _request = REQUEST.try_lock().map_err(|_| "Qoder đang xử lý yêu cầu khác.")?;
    let token = token.trim();
    validate_token(token)?;
    runtime_directory(&app)?;
    #[cfg(windows)]
    credential()?.set_password(token).map_err(|_| "Không thể lưu token vào Windows Credential Manager.")?;
    #[cfg(not(windows))]
    return Err("Bản tích hợp này hiện hỗ trợ lưu thông tin Qoder trên Windows.".into());
    VERIFIED.store(false, Ordering::Relaxed);
    qoder_status(app).await
}

#[tauri::command]
pub fn qoder_open_account() { crate::browser::open_url("https://qoder.com/account/integrations"); }

#[tauri::command]
pub async fn qoder_logout() -> Result<(), String> {
    let _request = REQUEST.try_lock().map_err(|_| "Hãy chờ Qoder hoàn tất yêu cầu rồi ngắt kết nối.")?;
    #[cfg(windows)]
    match credential()?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => {},
        Err(_) => return Err("Không thể xoá token Qoder khỏi Windows Credential Manager.".into()),
    }
    VERIFIED.store(false, Ordering::Relaxed);
    Ok(())
}

fn validate_prompt(prompt: &str) -> Result<(), String> {
    if prompt.trim().is_empty() || prompt.len() > MAX_PROMPT_BYTES {
        Err("Câu hỏi phải có nội dung và không vượt quá 64 KiB.".into())
    } else { Ok(()) }
}

#[tauri::command]
pub async fn qoder_chat<R: tauri::Runtime>(app: tauri::AppHandle<R>, prompt: String, model: Option<String>) -> Result<String, String> {
    validate_prompt(&prompt)?;
    if model.as_ref().is_some_and(|m| m.is_empty() || m.len() > 256 || m.chars().any(|c| c.is_whitespace() || c.is_control())) {
        return Err("Model Qoder không hợp lệ. Hãy tải lại danh sách model.".into());
    }
    let response = run_request(app, serde_json::json!({ "action": "chat", "prompt": prompt, "model": model })).await?;
    let answer = response["answer"].as_str().filter(|s| !s.trim().is_empty() && s.len() <= 256 * 1024)
        .ok_or("Qoder không trả về nội dung hợp lệ.")?.to_owned();
    VERIFIED.store(true, Ordering::Relaxed);
    Ok(answer)
}

#[tauri::command]
pub async fn qoder_models<R: tauri::Runtime>(app: tauri::AppHandle<R>) -> Result<serde_json::Value, String> {
    let response = run_request(app, serde_json::json!({ "action": "models" })).await?;
    let models = response.get("models").filter(|v| v.as_array().is_some_and(|a| a.len() <= 512))
        .ok_or("Qoder không trả về danh sách model hợp lệ.")?;
    Ok(models.clone())
}

async fn run_request<R: tauri::Runtime>(app: tauri::AppHandle<R>, mut request: serde_json::Value) -> Result<serde_json::Value, String> {
    let _request = REQUEST.try_lock().map_err(|_| "Qoder đang xử lý yêu cầu khác.")?;
    let token = read_token()?.ok_or("Hãy thêm Personal Access Token Qoder trước khi gửi câu hỏi.")?;
    VERIFIED.store(false, Ordering::Relaxed);
    let runtime = runtime_directory(&app)?;
    let directory = app.path().app_local_data_dir().map_err(|_| "Không tìm thấy thư mục ứng dụng.")?.join("qoder");
    std::fs::create_dir_all(&directory).map_err(|_| "Không tạo được thư mục làm việc Qoder.")?;
    if request["action"] == "chat" {
        let dir_for_sync = directory.clone();
        let instructions = tauri::async_runtime::spawn_blocking(move || resolve_instructions(&dir_for_sync))
            .await
            .map_err(|_| "Không thể tải file cấu hình agent Qoder từ GitHub.".to_string())??;
        request["instructions"] = instructions.into();
    }
    let mut command = tokio::process::Command::new(runtime.join("node.exe"));
    command.arg(runtime.join("runtime.mjs")).current_dir(&directory)
        .env("QODER_CONFIG_DIR", directory.join("config"))
        .env_remove("NODE_OPTIONS").env_remove("NODE_PATH")
        .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).kill_on_drop(true);
    #[cfg(windows)]
    command.creation_flags(0x08000000); // CREATE_NO_WINDOW, including SDK child hosts.
    let mut child = command.spawn().map_err(|_| "Không thể khởi động runtime Qoder.")?;
    request["token"] = token.into();
    // Omit Auto, rather than sending JSON null as an explicit model identifier.
    if request["model"].is_null() { request.as_object_mut().unwrap().remove("model"); }
    let payload = serde_json::to_vec(&request)
        .map_err(|_| "Không thể chuẩn bị câu hỏi Qoder.")?;
    let mut stdin = child.stdin.take().ok_or("Không thể gửi câu hỏi tới Qoder.")?;
    stdin.write_all(&payload).await.map_err(|_| "Runtime Qoder đã ngừng hoạt động.")?;
    drop(stdin);
    let output = tokio::time::timeout(Duration::from_secs(200), child.wait_with_output()).await
        .map_err(|_| "Qoder phản hồi quá lâu. Hãy thử lại.")?
        .map_err(|_| "Runtime Qoder đã ngừng hoạt động.")?;
    let response: serde_json::Value = serde_json::from_slice(&output.stdout)
        .map_err(|_| "Runtime Qoder trả về phản hồi không hợp lệ.")?;
    if !output.status.success() {
        VERIFIED.store(false, Ordering::Relaxed);
        return Err(if response["error"] == "timeout" { "Qoder phản hồi quá lâu. Hãy thử lại." }
            else if response["error"] == "model_unavailable" { "Model đã chọn không còn khả dụng. Hãy tải lại danh sách và chọn model khác." }
            else { "Qoder chưa thể trả lời. Hãy kiểm tra mạng, token còn hạn và hạn mức tài khoản Qoder." }.into());
    }
    Ok(response)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn validates_prompt_bytes_and_token_without_guessing_provider_format() {
        assert!(validate_prompt("Vẽ mạch đa hài hai LED").is_ok());
        assert!(validate_prompt(" \n").is_err());
        assert!(validate_prompt(&"a".repeat(MAX_PROMPT_BYTES)).is_ok());
        assert!(validate_prompt(&"đ".repeat(MAX_PROMPT_BYTES)).is_err());
        assert!(validate_token("example-token_not-a-real-secret").is_ok());
        for invalid in ["", "has space", "line\nbreak", "\0"] { assert!(validate_token(invalid).is_err()); }
        assert!(validate_token(&"x".repeat(2401)).is_err());
    }

    #[test]
    fn validates_github_agent_instructions_without_embedded_fallback() {
        assert!(validate_instructions("# BetterSPICE Qoder agent\nRules").is_some());
        assert!(validate_instructions("\u{feff}# BetterSPICE Qoder agent\nRules").is_some());
        assert!(validate_instructions("<html>Captive Portal</html>").is_none());
        assert!(validate_instructions("# BetterSPICE Qoder agent\n\0bad").is_none());
        let oversized = format!("# BetterSPICE Qoder agent\n{}", "x".repeat(MAX_INSTRUCTIONS_BYTES));
        assert!(validate_instructions(&oversized).is_none());

        let tmp = std::env::temp_dir().join(format!("bs-qoder-agent-test-{}", unix_now()));
        let _ = std::fs::remove_dir_all(&tmp);
        std::fs::create_dir_all(&tmp).unwrap();

        let cached_doc = "# BetterSPICE Qoder agent\nSynced from GitHub";
        std::fs::write(tmp.join("qoder-agent.cache.md"), cached_doc).unwrap();
        write_cache_meta(&tmp.join("qoder-agent.meta.json"), &AgentCacheMeta {
            etag: Some("\"v1\"".into()),
            checked_at: unix_now(),
        });
        assert_eq!(resolve_instructions(&tmp).unwrap(), cached_doc);

        let _ = std::fs::remove_dir_all(&tmp);
    }
}
