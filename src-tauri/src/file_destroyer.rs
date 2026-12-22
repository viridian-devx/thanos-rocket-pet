use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeleteResult {
    pub path: String,
    pub ok: bool,
    pub mode: String, // "recycle" | "permanent"
    pub message: String,
}

#[cfg(target_os = "windows")]
mod win_shell {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use std::ptr;

    const FO_DELETE: u32 = 0x0003;
    const FOF_SILENT: u16 = 0x0004;
    const FOF_NOCONFIRMATION: u16 = 0x0010;
    const FOF_ALLOWUNDO: u16 = 0x0040;
    const FOF_NOERRORUI: u16 = 0x0400;

    #[repr(C)]
    #[allow(non_snake_case)]
    struct SHFILEOPSTRUCTW {
        hwnd: isize,
        wFunc: u32,
        pFrom: *const u16,
        pTo: *const u16,
        fFlags: u16,
        fAnyOperationsAborted: i32,
        hNameMappings: isize,
        lpszProgressTitle: *const u16,
    }

    #[link(name = "shell32")]
    extern "system" {
        fn SHFileOperationW(lpFileOp: *mut SHFILEOPSTRUCTW) -> i32;
    }

    pub fn move_to_recycle_bin(path: &str) -> Result<(), String> {
        // SHFileOperationW requires double-null-terminated UTF-16 string
        let mut wide: Vec<u16> = OsStr::new(path).encode_wide().collect();
        wide.push(0);
        wide.push(0);

        let mut op = SHFILEOPSTRUCTW {
            hwnd: 0,
            wFunc: FO_DELETE,
            pFrom: wide.as_ptr(),
            pTo: ptr::null(),
            fFlags: FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_SILENT | FOF_NOERRORUI,
            fAnyOperationsAborted: 0,
            hNameMappings: 0,
            lpszProgressTitle: ptr::null(),
        };

        let code = unsafe { SHFileOperationW(&mut op) };
        if code == 0 && op.fAnyOperationsAborted == 0 {
            Ok(())
        } else {
            Err(format!("回收站操作失败 (错误码 {code})"))
        }
    }
}

/// 防止误删盘符根目录、系统目录与用户主目录
fn is_dangerous_root(path: &str) -> bool {
    let norm = path.trim().trim_end_matches(['\\', '/']).to_ascii_lowercase();
    if norm.is_empty() {
        return true;
    }
    // 例如 "c:" 或 "e:"
    if norm.len() == 2 && norm.as_bytes()[1] == b':' {
        return true;
    }

    let mut protected = vec![
        std::env::var("SystemRoot")
            .unwrap_or_else(|_| r"C:\Windows".to_string())
            .trim_end_matches(['\\', '/'])
            .to_ascii_lowercase(),
        std::env::var("ProgramFiles")
            .unwrap_or_else(|_| r"C:\Program Files".to_string())
            .trim_end_matches(['\\', '/'])
            .to_ascii_lowercase(),
        std::env::var("ProgramFiles(x86)")
            .unwrap_or_else(|_| r"C:\Program Files (x86)".to_string())
            .trim_end_matches(['\\', '/'])
            .to_ascii_lowercase(),
    ];

    if let Ok(profile) = std::env::var("USERPROFILE") {
        protected.push(profile.trim_end_matches(['\\', '/']).to_ascii_lowercase());
    }

    protected.iter().any(|p| p == &norm)
}

pub fn delete_paths(paths: &[String], permanent: bool) -> Vec<DeleteResult> {
    let mode = if permanent { "permanent" } else { "recycle" };
    let mut results = Vec::with_capacity(paths.len());

    for raw in paths {
        let p = Path::new(raw);
        if !p.exists() {
            results.push(DeleteResult {
                path: raw.clone(),
                ok: false,
                mode: mode.to_string(),
                message: "目标已不存在".to_string(),
            });
            continue;
        }
        let abs = std::fs::canonicalize(p)
            .map(|c| {
                let s = c.to_string_lossy().to_string();
                s.strip_prefix(r"\\?\").unwrap_or(&s).to_string()
            })
            .unwrap_or_else(|_| raw.clone());

        if is_dangerous_root(&abs) {
            results.push(DeleteResult {
                path: abs,
                ok: false,
                mode: mode.to_string(),
                message: "出于安全保护，拒绝删除系统或根目录".to_string(),
            });
            continue;
        }

        if permanent {
            let res = if Path::new(&abs).is_dir() {
                std::fs::remove_dir_all(&abs)
            } else {
                std::fs::remove_file(&abs)
            };
            match res {
                Ok(()) => results.push(DeleteResult {
                    path: abs,
                    ok: true,
                    mode: mode.to_string(),
                    message: "已永久化灰粉碎".to_string(),
                }),
                Err(e) => results.push(DeleteResult {
                    path: abs,
                    ok: false,
                    mode: mode.to_string(),
                    message: format!("删除失败: {e}"),
                }),
            }
        } else {
            #[cfg(target_os = "windows")]
            {
                match win_shell::move_to_recycle_bin(&abs) {
                    Ok(()) => results.push(DeleteResult {
                        path: abs,
                        ok: true,
                        mode: mode.to_string(),
                        message: "已移至回收站".to_string(),
                    }),
                    Err(msg) => results.push(DeleteResult {
                        path: abs,
                        ok: false,
                        mode: mode.to_string(),
                        message: msg,
                    }),
                }
            }
            #[cfg(not(target_os = "windows"))]
            {
                results.push(DeleteResult {
                    path: abs,
                    ok: false,
                    mode: mode.to_string(),
                    message: "当前平台不支持回收站操作".to_string(),
                });
            }
        }
    }

    results
}
