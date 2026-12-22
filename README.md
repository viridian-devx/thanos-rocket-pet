# 灭霸 (Thanos) & 小浣熊 (Rocket Raccoon) Q 版黏土人双人桌宠

基于 **Tauri v2 + Vite + React + TypeScript + Tailwind CSS** 构建的 Windows 透明置顶双人桌面宠物应用，内置 **Nendoroid #1247 灭霸** 与 **#1764 小浣熊** 同系列 **13 张高清透明底动作素材**，按 **约 2.35 : 1** 明显体型差呈现（灭霸 `232px` / 小浣熊 `98px`），搭配暗金右键完整功能菜单、六宝石能量条、离线音效合成与**拖拽文件响指摧毁（默认安全移至 Windows 回收站）**。

![13 张黏土人动作总览](docs/sprites-preview.png)

## ✨ 核心功能

- **13 张 Q 版黏土人独立动作图**（`public/assets/pets/`，同时支持热替换 `.png` / `.apng` / `.gif` / `.webm`）：
  - **灭霸（6 动作）**：`idle` 持双刃大刀、`drag` 张臂晃动+汗滴、`snap` 举手套咬牙+金紫星芒、`glare` 黑化气场+💢生气青筋、`flex` 六宝石彩虹闪烁、`slash` 冲刺挥刀+金紫刀光弧
  - **小浣熊（7 动作）**：`idle` 抱胸酷姿、`drag` 委屈大眼+汗滴、`steal` 炸毛飞身偷手套、`dust` 褪色化灰+粒子、`laugh` 摊手吐槽（「灭建国」梗）、`salute` 坏笑拔枪、`shoot` 腾空双枪喷火开炮
- **暗金右键完整功能菜单**：
  - `⚔️ 技能与实机动作 >`（响指 / 双刃大刀 / 炫耀宝石 / 开炮 / 偷手套 / “灭建国”梗 / 恢复待机）
  - `💥 文件摧毁设置 >`（选择文件摧毁 / 安全回收站模式 / 永久粉碎模式 / 删除前确认弹窗）
  - `⚡ 一键拉满六宝石能量 (100)`（能量 ≥ 50 自动触发**强化宇宙响指 + 震屏 + 和弦冲击音效**）
  - `📦 资源与导入 >`（打开素材目录 / 3D 模型目录 / 四视图设定图 / 热重载素材）
  - `📏 桌宠大小 >`（`小 80%` / `标准 100%` / `大 120%` / `超大 140%`）
  - `✓ 自动小剧场 / 互动`、`✓ 始终置顶`、`✓ 语音与音效` + 实时**音量滑块**
  - `🔒 锁定穿透（防误触）`、`↩️ 重置到右下角`、`🚪 退出灭霸与小浣熊`
- **系统托盘兜底**：显示/隐藏、触发各项动作、锁定/恢复鼠标穿透（防止自动穿透死锁）、重置位置与彻底退出。
- **拖拽文件响指摧毁**：默认调用 Windows 原生 `SHFileOperationW` 将目标移至**回收站**，内置盘符根目录 / `Windows` / `Program Files` / 用户主目录保护。
- **离线 Web Audio 音效合成**：无需外部音频文件，支持开关与音量调节。

## 🎮 操作说明

| 操作 | 效果 |
| --- | --- |
| **左键单击** | 灭霸打响指（≥ 50 能量强化）；小浣熊坏笑吐槽 +8 能量 |
| **左键双击** | 灭霸释放双刃大刀挥斩；小浣熊腾空双枪射击 |
| **左键按住拖拽** | 平滑拖动整个桌宠窗口 |
| **拖入文件 / 文件夹** | 弹出确认框并用响指摧毁目标（默认安全回收站） |
| **右键点击角色** | 打开深紫暗金完整功能菜单 |

## 🛠️ 开发与构建

```powershell
npm install
npm.cmd run tauri dev          # 开发启动
npm.cmd run build              # 前端校验与打包
cargo check --manifest-path src-tauri/Cargo.toml
npm.cmd run tauri build -- --no-bundle   # Release 打包
```

## 📁 目录结构

```text
thanos-rocket-pet/
├── public/assets/pets/          # 13 张透明底角色动作 PNG（热加载支持）
├── docs/
│   ├── sprites-preview.png      # 13 动作总览与 2:1 体型差预览
│   ├── model-sheets/            # 早期 3D 方案四视图参考
│   └── models/                  # 早期 3D 方案 .glb 文件
├── src/
│   ├── components/              # PetCharacter / SpeechBubble / ContextMenu / ConfirmDestroyDialog
│   ├── config/                  # petAssets / petDialogues
│   ├── hooks/                   # usePetStateMachine
│   ├── utils/                   # soundEngine（Web Audio 离线音效合成）
│   └── App.tsx
└── src-tauri/
    ├── src/lib.rs               # 托盘、窗口定位、穿透、文件选择器、热加载
    ├── src/file_destroyer.rs    # Windows 原生回收站删除与安全保护
    ├── capabilities/default.json
    └── tauri.conf.json
```

## ⚠️ 版权与非商业声明

本项目原创源代码仅用于个人学习与非商业交流。灭霸（Thanos）、小浣熊（Rocket Raccoon）及相关黏土人形象、名称与设定版权均归 **Marvel / Disney** 及 **Good Smile Company** 等原权利方所有；如权利方认为存在不当之处，请联系仓库维护者立即移除。
