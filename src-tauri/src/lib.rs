mod file_destroyer;

use file_destroyer::DeleteResult;
use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::sync::Mutex;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, State, WebviewWindow, Wry,
};

const MENU_TOGGLE_VISIBLE: &str = "toggle-visible";
const MENU_TRIGGER_SKIT: &str = "trigger-skit";
const MENU_TRIGGER_SNAP: &str = "trigger-snap";
const MENU_TRIGGER_SLASH: &str = "trigger-slash";
const MENU_TRIGGER_SHOOT: &str = "trigger-shoot";
const MENU_TRIGGER_BANTER: &str = "trigger-banter";
const MENU_TRIGGER_FLEX: &str = "trigger-flex";
const MENU_FILL_ENERGY: &str = "fill-energy";
const MENU_TOGGLE_CLICK_THROUGH: &str = "toggle-click-through";
const MENU_RESET_POSITION: &str = "reset-position";
const MENU_QUIT: &str = "quit";

const LABEL_LOCK_CLICK_THROUGH: &str = "锁定穿透（防误触）";
const LABEL_UNLOCK_CLICK_THROUGH: &str = "恢复交互";

const EVENT_TRIGGER_SKIT: &str = "pet://trigger-skit";
const EVENT_TRIGGER_SNAP: &str = "pet://trigger-snap";
const EVENT_TRIGGER_SLASH: &str = "pet://trigger-slash";
const EVENT_TRIGGER_SHOOT: &str = "pet://trigger-shoot";
const EVENT_TRIGGER_BANTER: &str = "pet://trigger-banter";
const EVENT_TRIGGER_FLEX: &str = "pet://trigger-flex";
const EVENT_FILL_ENERGY: &str = "pet://fill-energy";
const EVENT_CLICK_THROUGH_CHANGED: &str = "pet://click-through-changed";

const BASE_WIN_W: f64 = 520.0;
const BASE_WIN_H: f64 = 400.0;

pub struct AppState {
    click_through: Mutex<bool>,
    click_through_item: Mutex<Option<MenuItem<Wry>>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            click_through: Mutex::new(false),
            click_through_item: Mutex::new(None),
        }
    }
}

/// 将桌宠窗口定位到主显示器右下角，并预留任务栏与右侧边距
fn position_bottom_right(window: &WebviewWindow) -> tauri::Result<()> {
    if let Some(monitor) = window.primary_monitor()? {
        let screen_pos = monitor.position();
        let screen_size = monitor.size();
        let scale = monitor.scale_factor();

        let win_size = window.outer_size().unwrap_or(tauri::PhysicalSize {
            width: (BASE_WIN_W * scale) as u32,
            height: (BASE_WIN_H * scale) as u32,
        });

        let margin_right = (14.0 * scale) as i32;
        let margin_bottom = (50.0 * scale) as i32;

        let x = screen_pos.x + screen_size.width as i32 - win_size.width as i32 - margin_right;
        let y = screen_pos.y + screen_size.height as i32 - win_size.height as i32 - margin_bottom;

        window.set_position(PhysicalPosition::new(x.max(screen_pos.x), y.max(screen_pos.y)))?;
    }
    Ok(())
}

/// 切换鼠标穿透状态并同步托盘菜单文案与前端状态
fn apply_click_through(app: &AppHandle, enabled: bool) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "未找到主窗口 main".to_string())?;

    window
        .set_ignore_cursor_events(enabled)
        .map_err(|e| format!("设置鼠标穿透失败: {e}"))?;

    let state = app.state::<AppState>();
    if let Ok(mut flag) = state.click_through.lock() {
        *flag = enabled;
    }

    if let Ok(guard) = state.click_through_item.lock() {
        if let Some(item) = guard.as_ref() {
            let label = if enabled {
                LABEL_UNLOCK_CLICK_THROUGH
            } else {
                LABEL_LOCK_CLICK_THROUGH
            };
            let _ = item.set_text(label);
        };
    }

    let _ = app.emit(EVENT_CLICK_THROUGH_CHANGED, enabled);
    Ok(())
}

fn toggle_window_visibility(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let visible = window.is_visible().unwrap_or(true);
        if visible {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

#[tauri::command]
fn set_click_through(app: AppHandle, enabled: bool) -> Result<(), String> {
    apply_click_through(&app, enabled)
}

#[tauri::command]
fn get_click_through(state: State<AppState>) -> bool {
    state.click_through.lock().map(|v| *v).unwrap_or(false)
}

#[tauri::command]
fn set_always_on_top(window: WebviewWindow, enabled: bool) -> Result<(), String> {
    window
        .set_always_on_top(enabled)
        .map_err(|e| format!("设置始终置顶失败: {e}"))
}

#[tauri::command]
fn set_window_scale(window: WebviewWindow, scale: f64) -> Result<(), String> {
    let clamped = scale.clamp(0.75, 1.5);
    // 窗口始终保持足够宽以完整容纳右键二级菜单，同时随缩放调整高度
    let w = (BASE_WIN_W * clamped.max(0.95)).round();
    let h = (BASE_WIN_H * clamped.max(0.95)).round();
    window
        .set_size(LogicalSize::new(w, h))
        .map_err(|e| format!("调整窗口大小失败: {e}"))?;
    let _ = position_bottom_right(&window);
    Ok(())
}

#[tauri::command]
fn reset_window_position(window: WebviewWindow) -> Result<(), String> {
    position_bottom_right(&window).map_err(|e| format!("重置窗口位置失败: {e}"))
}

#[tauri::command]
fn exit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn destroy_files(paths: Vec<String>, permanent: bool) -> Vec<DeleteResult> {
    file_destroyer::delete_paths(&paths, permanent)
}

/// 调用 Windows 原生文件选择器选择待“响指摧毁”的文件
#[tauri::command]
fn pick_files_to_destroy() -> Result<Vec<String>, String> {
    #[cfg(target_os = "windows")]
    {
        let script = r#"
Add-Type -AssemblyName System.Windows.Forms
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$dlg = New-Object System.Windows.Forms.OpenFileDialog
$dlg.Title = '选择要交给灭霸响指摧毁的文件'
$dlg.Multiselect = $true
$dlg.Filter = '所有文件 (*.*)|*.*'
if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
  $dlg.FileNames | ConvertTo-Json -Compress
}
"#;
        let output = Command::new("powershell")
            .args(["-NoProfile", "-STA", "-WindowStyle", "Hidden", "-Command", script])
            .output()
            .map_err(|e| format!("无法打开文件选择框: {e}"))?;

        let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
        if stdout.is_empty() {
            return Ok(vec![]);
        }
        if stdout.starts_with('[') {
            let list: Vec<String> = serde_json::from_str(&stdout).unwrap_or_default();
            return Ok(list);
        }
        if let Ok(single) = serde_json::from_str::<String>(&stdout) {
            return Ok(vec![single]);
        }
        Ok(vec![])
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(vec![])
    }
}

/// 打开素材、3D 模型或四视图设定目录
#[tauri::command]
fn open_local_folder(kind: String) -> Result<(), String> {
    let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_dir = exe_path
        .parent()
        .ok_or_else(|| "无法定位程序目录".to_string())?;

    let target = match kind.as_str() {
        "models" => exe_dir.join("docs").join("models"),
        "sheets" => exe_dir.join("docs").join("model-sheets"),
        _ => exe_dir.join("assets").join("pets"),
    };
    let _ = fs::create_dir_all(&target);

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(&target)
            .spawn()
            .map_err(|e| format!("打开目录失败: {e}"))?;
    }
    Ok(())
}

/// 轻量 Base64 编码器（避免为外置素材回退引入额外依赖）
fn encode_base64(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(((input.len() + 2) / 3) * 4);
    let mut i = 0;
    while i < input.len() {
        let b0 = input[i] as u32;
        let b1 = if i + 1 < input.len() { input[i + 1] as u32 } else { 0 };
        let b2 = if i + 2 < input.len() { input[i + 2] as u32 } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;

        out.push(TABLE[((triple >> 18) & 0x3F) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3F) as usize] as char);
        if i + 1 < input.len() {
            out.push(TABLE[((triple >> 6) & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
        if i + 2 < input.len() {
            out.push(TABLE[(triple & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
        i += 3;
    }
    out
}

fn is_safe_asset_name(name: &str) -> bool {
    !name.is_empty()
        && !name.contains('/')
        && !name.contains('\\')
        && !name.contains("..")
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
}

fn mime_for_asset(name: &str) -> Option<&'static str> {
    let lower = name.to_ascii_lowercase();
    if lower.ends_with(".png") {
        Some("image/png")
    } else if lower.ends_with(".apng") {
        Some("image/apng")
    } else if lower.ends_with(".gif") {
        Some("image/gif")
    } else if lower.ends_with(".webp") {
        Some("image/webp")
    } else if lower.ends_with(".webm") {
        Some("video/webm")
    } else {
        None
    }
}

/// 当打包后的内嵌资源不存在时，允许直接从 exe 同级 `assets/pets/` 目录热加载真图素材
#[tauri::command]
fn load_external_asset(file_name: String) -> Option<String> {
    if !is_safe_asset_name(&file_name) {
        return None;
    }
    let mime = mime_for_asset(&file_name)?;
    let exe_path = std::env::current_exe().ok()?;
    let exe_dir = exe_path.parent()?;

    let candidates: [PathBuf; 2] = [
        exe_dir.join("assets").join("pets").join(&file_name),
        exe_dir.join("public").join("assets").join("pets").join(&file_name),
    ];

    for path in candidates {
        if path.is_file() {
            let bytes = fs::read(&path).ok()?;
            return Some(format!("data:{mime};base64,{}", encode_base64(&bytes)));
        }
    }
    None
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let toggle_visible = MenuItem::with_id(app, MENU_TOGGLE_VISIBLE, "显示 / 隐藏桌宠", true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let trigger_skit = MenuItem::with_id(app, MENU_TRIGGER_SKIT, "立即触发小剧场", true, None::<&str>)?;
    let trigger_snap = MenuItem::with_id(app, MENU_TRIGGER_SNAP, "立即打响指", true, None::<&str>)?;
    let trigger_slash = MenuItem::with_id(app, MENU_TRIGGER_SLASH, "双刃大刀挥斩", true, None::<&str>)?;
    let trigger_shoot = MenuItem::with_id(app, MENU_TRIGGER_SHOOT, "小浣熊开炮炫技", true, None::<&str>)?;
    let trigger_banter = MenuItem::with_id(app, MENU_TRIGGER_BANTER, "触发“灭建国”梗", true, None::<&str>)?;
    let trigger_flex = MenuItem::with_id(app, MENU_TRIGGER_FLEX, "炫耀宝石（双人比帅）", true, None::<&str>)?;
    let fill_energy = MenuItem::with_id(app, MENU_FILL_ENERGY, "一键拉满六宝石能量 (100)", true, None::<&str>)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let toggle_click_through = MenuItem::with_id(
        app,
        MENU_TOGGLE_CLICK_THROUGH,
        LABEL_LOCK_CLICK_THROUGH,
        true,
        None::<&str>,
    )?;
    let reset_pos = MenuItem::with_id(app, MENU_RESET_POSITION, "重置到右下角", true, None::<&str>)?;
    let sep3 = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, MENU_QUIT, "退出", true, None::<&str>)?;

    {
        let state = app.state::<AppState>();
        if let Ok(mut guard) = state.click_through_item.lock() {
            *guard = Some(toggle_click_through.clone());
        };
    }

    let menu = Menu::with_items(
        app,
        &[
            &toggle_visible,
            &sep1,
            &trigger_skit,
            &trigger_snap,
            &trigger_slash,
            &trigger_shoot,
            &trigger_banter,
            &trigger_flex,
            &fill_energy,
            &sep2,
            &toggle_click_through,
            &reset_pos,
            &sep3,
            &quit,
        ],
    )?;

    let mut builder = TrayIconBuilder::with_id("pet-tray")
        .menu(&menu)
        .tooltip("灭霸 & 小浣熊桌宠（右键角色打开完整菜单）")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let show_and_emit = |ev: &str| {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                }
                let _ = app.emit(ev, ());
            };
            match event.id.as_ref() {
                MENU_TOGGLE_VISIBLE => toggle_window_visibility(app),
                MENU_TRIGGER_SKIT => show_and_emit(EVENT_TRIGGER_SKIT),
                MENU_TRIGGER_SNAP => show_and_emit(EVENT_TRIGGER_SNAP),
                MENU_TRIGGER_SLASH => show_and_emit(EVENT_TRIGGER_SLASH),
                MENU_TRIGGER_SHOOT => show_and_emit(EVENT_TRIGGER_SHOOT),
                MENU_TRIGGER_BANTER => show_and_emit(EVENT_TRIGGER_BANTER),
                MENU_TRIGGER_FLEX => show_and_emit(EVENT_TRIGGER_FLEX),
                MENU_FILL_ENERGY => show_and_emit(EVENT_FILL_ENERGY),
                MENU_TOGGLE_CLICK_THROUGH => {
                    let current = app
                        .state::<AppState>()
                        .click_through
                        .lock()
                        .map(|v| *v)
                        .unwrap_or(false);
                    let _ = apply_click_through(app, !current);
                }
                MENU_RESET_POSITION => {
                    if let Some(win) = app.get_webview_window("main") {
                        let _ = win.show();
                        let _ = position_bottom_right(&win);
                    }
                }
                MENU_QUIT => {
                    app.exit(0);
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_window_visibility(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            set_click_through,
            get_click_through,
            set_always_on_top,
            set_window_scale,
            reset_window_position,
            exit_app,
            destroy_files,
            pick_files_to_destroy,
            open_local_folder,
            load_external_asset
        ])
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = position_bottom_right(&window);
                let _ = window.show();
            }
            build_tray(app.handle())?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
