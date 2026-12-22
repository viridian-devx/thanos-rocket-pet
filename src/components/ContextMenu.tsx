import React, { useEffect, useRef, useState } from "react";

export interface ContextMenuProps {
  open: boolean;
  x: number;
  y: number;
  onClose: () => void;
  // 状态项
  scale: number;
  autoSkit: boolean;
  alwaysOnTop: boolean;
  sfxEnabled: boolean;
  volume: number;
  permanentDelete: boolean;
  confirmBeforeDelete: boolean;
  // 动作回调
  onSnap: () => void;
  onSlash: () => void;
  onShoot: () => void;
  onSteal: () => void;
  onBanter: () => void;
  onFlex: () => void;
  onIdle: () => void;
  onPickFilesDestroy: () => void;
  onTogglePermanent: () => void;
  onToggleConfirmDelete: () => void;
  onFillEnergy: () => void;
  onOpenFolder: (kind: "assets" | "models" | "sheets") => void;
  onReloadAssets: () => void;
  onSetScale: (s: number) => void;
  onToggleAutoSkit: () => void;
  onToggleAlwaysOnTop: () => void;
  onToggleSfx: () => void;
  onChangeVolume: (v: number) => void;
  onLockClickThrough: () => void;
  onResetPosition: () => void;
  onExit: () => void;
}

type SubmenuId = "actions" | "destroy" | "assets" | "size" | null;

const MENU_W = 224;
const MENU_H = 342;
const SUB_W = 192;

export const ContextMenu: React.FC<ContextMenuProps> = (props) => {
  const { open, x, y, onClose } = props;
  const [sub, setSub] = useState<SubmenuId>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setSub(null);
      return;
    }
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 520;
  const vh = typeof window !== "undefined" ? window.innerHeight : 400;

  const left = Math.max(8, Math.min(x, vw - MENU_W - 10));
  const top = Math.max(8, Math.min(y - MENU_H + 30, vh - MENU_H - 8));
  const openSubLeft = left + MENU_W + SUB_W > vw - 6;

  const run = (fn: () => void) => {
    fn();
    onClose();
  };

  const itemCls =
    "w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-[12px] rounded-md text-[#f6e7c3] hover:bg-[#5c237a] hover:text-[#ffe8a3] transition-colors cursor-pointer select-none";
  const subCls = `absolute ${openSubLeft ? "right-[calc(100%+4px)]" : "left-[calc(100%+4px)]"} top-0 w-[192px] rounded-[9px] border-2 border-[#c99a44] bg-[#16101c] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.88)] z-50`;
  const sepCls = "my-1 h-[1px] bg-[#634b25] mx-2";

  return (
    <div
      ref={rootRef}
      style={{
        left,
        top,
        width: MENU_W,
        backgroundColor: "#16101c",
      }}
      className="fixed z-50 rounded-[10px] border-2 border-[#d4a146] p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.92)] pointer-events-auto select-none"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* 1. 技能与实机动作 > */}
      <div
        className="relative"
        onMouseEnter={() => setSub("actions")}
        onMouseLeave={() => setSub((cur) => (cur === "actions" ? null : cur))}
      >
        <button className={itemCls}>
          <span className="flex items-center gap-2">
            <span>⚔️</span>
            <span>技能与实机动作</span>
          </span>
          <span className="text-[#c99a44]">›</span>
        </button>
        {sub === "actions" && (
          <div className={subCls} style={{ backgroundColor: "#16101c" }}>
            <button className={itemCls} onClick={() => run(props.onSnap)}>
              <span>✨ 打响指（化灰小浣熊）</span>
            </button>
            <button className={itemCls} onClick={() => run(props.onSlash)}>
              <span>🗡️ 双刃大刀挥斩</span>
            </button>
            <button className={itemCls} onClick={() => run(props.onFlex)}>
              <span>💎 炫耀无限宝石</span>
            </button>
            <div className={sepCls} />
            <button className={itemCls} onClick={() => run(props.onShoot)}>
              <span>🔫 小浣熊开炮炫技</span>
            </button>
            <button className={itemCls} onClick={() => run(props.onSteal)}>
              <span>🦝 小浣熊偷手套</span>
            </button>
            <button className={itemCls} onClick={() => run(props.onBanter)}>
              <span>😂 “灭建国”梗对话</span>
            </button>
            <div className={sepCls} />
            <button className={itemCls} onClick={() => run(props.onIdle)}>
              <span>😌 恢复待机</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. 文件摧毁设置 > */}
      <div
        className="relative"
        onMouseEnter={() => setSub("destroy")}
        onMouseLeave={() => setSub((cur) => (cur === "destroy" ? null : cur))}
      >
        <button className={itemCls}>
          <span className="flex items-center gap-2">
            <span>💥</span>
            <span>文件摧毁设置</span>
          </span>
          <span className="text-[#c99a44]">›</span>
        </button>
        {sub === "destroy" && (
          <div className={subCls} style={{ backgroundColor: "#16101c" }}>
            <button
              className={itemCls}
              onClick={() => run(props.onPickFilesDestroy)}
            >
              <span>📂 选择文件响指摧毁…</span>
            </button>
            <div className={sepCls} />
            <button
              className={itemCls}
              onClick={() => {
                if (props.permanentDelete) props.onTogglePermanent();
              }}
            >
              <span>
                {!props.permanentDelete ? "✓ " : "　 "}安全模式（回收站）
              </span>
            </button>
            <button
              className={itemCls}
              onClick={() => {
                if (!props.permanentDelete) props.onTogglePermanent();
              }}
            >
              <span className="text-rose-300">
                {props.permanentDelete ? "✓ " : "　 "}永久粉碎（慎用）
              </span>
            </button>
            <div className={sepCls} />
            <button
              className={itemCls}
              onClick={() => props.onToggleConfirmDelete()}
            >
              <span>
                {props.confirmBeforeDelete ? "✓ " : "　 "}删除前确认弹窗
              </span>
            </button>
          </div>
        )}
      </div>

      <div className={sepCls} />

      {/* 3. 一键拉满六宝石能量 (100) */}
      <button
        className={`${itemCls} text-[#fde047] font-semibold`}
        onClick={() => run(props.onFillEnergy)}
      >
        <span className="flex items-center gap-2">
          <span>⚡</span>
          <span>一键拉满六宝石能量 (100)</span>
        </span>
      </button>

      {/* 4. 资源与导入 > */}
      <div
        className="relative"
        onMouseEnter={() => setSub("assets")}
        onMouseLeave={() => setSub((cur) => (cur === "assets" ? null : cur))}
      >
        <button className={itemCls}>
          <span className="flex items-center gap-2">
            <span>📦</span>
            <span>资源与导入</span>
          </span>
          <span className="text-[#c99a44]">›</span>
        </button>
        {sub === "assets" && (
          <div className={subCls} style={{ backgroundColor: "#16101c" }}>
            <button
              className={itemCls}
              onClick={() => run(() => props.onOpenFolder("assets"))}
            >
              <span>🖼️ 打开素材目录</span>
            </button>
            <button
              className={itemCls}
              onClick={() => run(() => props.onOpenFolder("models"))}
            >
              <span>🧊 打开 3D 模型 (.glb)</span>
            </button>
            <button
              className={itemCls}
              onClick={() => run(() => props.onOpenFolder("sheets"))}
            >
              <span>📐 打开四视图设定图</span>
            </button>
            <div className={sepCls} />
            <button className={itemCls} onClick={() => run(props.onReloadAssets)}>
              <span>🔄 重新加载素材</span>
            </button>
          </div>
        )}
      </div>

      {/* 5. 桌宠大小 > */}
      <div
        className="relative"
        onMouseEnter={() => setSub("size")}
        onMouseLeave={() => setSub((cur) => (cur === "size" ? null : cur))}
      >
        <button className={itemCls}>
          <span className="flex items-center gap-2">
            <span>📏</span>
            <span>桌宠大小</span>
          </span>
          <span className="text-[#c99a44]">›</span>
        </button>
        {sub === "size" && (
          <div className={subCls} style={{ backgroundColor: "#16101c" }}>
            {[
              { label: "小 (80%)", v: 0.8 },
              { label: "标准 (100%)", v: 1.0 },
              { label: "大 (120%)", v: 1.2 },
              { label: "超大 (140%)", v: 1.4 },
            ].map((opt) => (
              <button
                key={opt.v}
                className={itemCls}
                onClick={() => run(() => props.onSetScale(opt.v))}
              >
                <span>
                  {Math.abs(props.scale - opt.v) < 0.05 ? "✓ " : "　 "}
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={sepCls} />

      {/* 6. 快捷开关 */}
      <button className={itemCls} onClick={props.onToggleAutoSkit}>
        <span className="flex items-center gap-2">
          <span className="w-3 text-[#fde047]">{props.autoSkit ? "✓" : ""}</span>
          <span>自动小剧场 / 互动</span>
        </span>
      </button>

      <button className={itemCls} onClick={props.onToggleAlwaysOnTop}>
        <span className="flex items-center gap-2">
          <span className="w-3 text-[#fde047]">
            {props.alwaysOnTop ? "✓" : ""}
          </span>
          <span>始终置顶</span>
        </span>
      </button>

      <button className={itemCls} onClick={props.onToggleSfx}>
        <span className="flex items-center gap-2">
          <span className="w-3 text-[#fde047]">
            {props.sfxEnabled ? "✓" : ""}
          </span>
          <span>语音与音效</span>
        </span>
      </button>

      {/* 音量滑块 */}
      <div className="flex items-center gap-2 px-3 py-1.5 text-[11px] text-[#e6d5b2]">
        <span className="shrink-0">音量</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(props.volume * 100)}
          onChange={(e) => props.onChangeVolume(Number(e.target.value) / 100)}
          className="w-full h-1.5 accent-[#38bdf8] cursor-pointer"
        />
      </div>

      <div className={sepCls} />

      <button className={itemCls} onClick={() => run(props.onLockClickThrough)}>
        <span className="flex items-center gap-2">
          <span>🔒</span>
          <span>锁定穿透（防误触）</span>
        </span>
      </button>
      <button className={itemCls} onClick={() => run(props.onResetPosition)}>
        <span className="flex items-center gap-2">
          <span>↩️</span>
          <span>重置到右下角</span>
        </span>
      </button>

      <div className={sepCls} />

      <button
        className={`${itemCls} hover:bg-[#7f1d1d] hover:text-rose-100`}
        onClick={() => run(props.onExit)}
      >
        <span className="flex items-center gap-2">
          <span>🚪</span>
          <span>退出灭霸与小浣熊</span>
        </span>
      </button>
    </div>
  );
};
