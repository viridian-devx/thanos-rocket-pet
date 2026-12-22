import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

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
const SUB_W = 198;
const SUB_CLOSE_DELAY_MS = 220;

export const ContextMenu: React.FC<ContextMenuProps> = (props) => {
  const { open, x, y, onClose } = props;
  const [sub, setSub] = useState<SubmenuId>(null);
  const [measuredH, setMeasuredH] = useState<number>(360);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleCloseSub = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setSub(null);
      closeTimerRef.current = null;
    }, SUB_CLOSE_DELAY_MS);
  }, [cancelCloseTimer]);

  const openSubmenu = useCallback(
    (id: Exclude<SubmenuId, null>) => {
      cancelCloseTimer();
      setSub(id);
    },
    [cancelCloseTimer],
  );

  // 动态测量真实菜单高度，确保「退出」等底部选项永远不会被窗口裁切
  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    if (rect.height > 100 && Math.abs(rect.height - measuredH) > 2) {
      setMeasuredH(Math.ceil(rect.height));
    }
  }, [open, measuredH]);

  useEffect(() => {
    if (!open) {
      cancelCloseTimer();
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
    const handleBlur = () => {
      onClose();
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("blur", handleBlur);
    return () => {
      cancelCloseTimer();
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("blur", handleBlur);
    };
  }, [open, onClose, cancelCloseTimer]);

  if (!open) return null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 520;
  const vh = typeof window !== "undefined" ? window.innerHeight : 430;

  const left = Math.max(8, Math.min(x, vw - MENU_W - 10));
  const top = Math.max(8, Math.min(y - measuredH + 28, vh - measuredH - 8));

  // 自动选择有足够空间的弹出方向，防止二级菜单越出左右边界
  const spaceRight = vw - (left + MENU_W) - 8;
  const spaceLeft = left - 8;
  const openSubLeft = spaceRight < SUB_W && spaceLeft >= spaceRight;

  // 使用透明 padding 作为无缝悬停桥接层（消除 4px 空隙导致的离开消失 Bug）
  const subWrapperCls = `absolute top-[-6px] ${
    openSubLeft ? "right-full pr-1.5" : "left-full pl-1.5"
  } z-50`;
  const subPanelCls =
    "w-[192px] rounded-[9px] border-2 border-[#c99a44] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.9)]";

  const run = (fn: () => void) => {
    cancelCloseTimer();
    fn();
    onClose();
  };

  const itemCls =
    "w-full flex items-center justify-between gap-2 px-3 py-1 text-left text-[12px] leading-snug rounded-md text-[#f6e7c3] hover:bg-[#5c237a] hover:text-[#ffe8a3] transition-colors cursor-pointer select-none";
  const sepCls = "my-1 h-[1px] bg-[#634b25] mx-2";

  const renderSubmenu = (
    id: Exclude<SubmenuId, null>,
    label: string,
    icon: string,
    children: React.ReactNode,
  ) => (
    <div
      className="relative"
      onMouseEnter={() => openSubmenu(id)}
      onMouseLeave={scheduleCloseSub}
    >
      <button
        type="button"
        className={`${itemCls} ${
          sub === id ? "bg-[#5c237a] text-[#ffe8a3]" : ""
        }`}
        onClick={() => {
          cancelCloseTimer();
          setSub((cur) => (cur === id ? null : id));
        }}
      >
        <span className="flex items-center gap-2">
          <span>{icon}</span>
          <span>{label}</span>
        </span>
        <span className="text-[#c99a44]">›</span>
      </button>
      {sub === id && (
        <div
          className={subWrapperCls}
          onMouseEnter={cancelCloseTimer}
          onMouseLeave={scheduleCloseSub}
        >
          <div className={subPanelCls} style={{ backgroundColor: "#16101c" }}>
            {children}
          </div>
        </div>
      )}
    </div>
  );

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
      onMouseLeave={scheduleCloseSub}
    >
      {/* 1. 技能与实机动作 > */}
      {renderSubmenu(
        "actions",
        "技能与实机动作",
        "⚔️",
        <>
          <button type="button" className={itemCls} onClick={() => run(props.onSnap)}>
            <span>✨ 打响指（化灰小浣熊）</span>
          </button>
          <button type="button" className={itemCls} onClick={() => run(props.onSlash)}>
            <span>🗡️ 双刃大刀挥斩</span>
          </button>
          <button type="button" className={itemCls} onClick={() => run(props.onFlex)}>
            <span>💎 炫耀无限宝石</span>
          </button>
          <div className={sepCls} />
          <button type="button" className={itemCls} onClick={() => run(props.onShoot)}>
            <span>🔫 小浣熊开炮炫技</span>
          </button>
          <button type="button" className={itemCls} onClick={() => run(props.onSteal)}>
            <span>🦝 小浣熊偷手套</span>
          </button>
          <button type="button" className={itemCls} onClick={() => run(props.onBanter)}>
            <span>😂 “灭建国”梗对话</span>
          </button>
          <div className={sepCls} />
          <button type="button" className={itemCls} onClick={() => run(props.onIdle)}>
            <span>😌 恢复待机</span>
          </button>
        </>,
      )}

      {/* 2. 文件摧毁设置 > */}
      {renderSubmenu(
        "destroy",
        "文件摧毁设置",
        "💥",
        <>
          <button
            type="button"
            className={itemCls}
            onClick={() => run(props.onPickFilesDestroy)}
          >
            <span>📂 选择文件响指摧毁…</span>
          </button>
          <div className={sepCls} />
          <button
            type="button"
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
            type="button"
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
            type="button"
            className={itemCls}
            onClick={() => props.onToggleConfirmDelete()}
          >
            <span>
              {props.confirmBeforeDelete ? "✓ " : "　 "}删除前确认弹窗
            </span>
          </button>
        </>,
      )}

      <div className={sepCls} />

      {/* 3. 一键拉满六宝石能量 (100) */}
      <button
        type="button"
        className={`${itemCls} text-[#fde047] font-semibold`}
        onMouseEnter={() => scheduleCloseSub()}
        onClick={() => run(props.onFillEnergy)}
      >
        <span className="flex items-center gap-2">
          <span>⚡</span>
          <span>一键拉满六宝石能量 (100)</span>
        </span>
      </button>

      {/* 4. 资源与导入 > */}
      {renderSubmenu(
        "assets",
        "资源与导入",
        "📦",
        <>
          <button
            type="button"
            className={itemCls}
            onClick={() => run(() => props.onOpenFolder("assets"))}
          >
            <span>🖼️ 打开素材目录</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => run(() => props.onOpenFolder("models"))}
          >
            <span>🧊 打开 3D 模型 (.glb)</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => run(() => props.onOpenFolder("sheets"))}
          >
            <span>📐 打开四视图设定图</span>
          </button>
          <div className={sepCls} />
          <button
            type="button"
            className={itemCls}
            onClick={() => run(props.onReloadAssets)}
          >
            <span>🔄 重新加载素材</span>
          </button>
        </>,
      )}

      {/* 5. 桌宠大小 > */}
      {renderSubmenu(
        "size",
        "桌宠大小",
        "📏",
        <>
          {[
            { label: "小 (80%)", v: 0.8 },
            { label: "标准 (100%)", v: 1.0 },
            { label: "大 (120%)", v: 1.2 },
            { label: "超大 (140%)", v: 1.4 },
          ].map((opt) => (
            <button
              type="button"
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
        </>,
      )}

      <div className={sepCls} />

      {/* 6. 快捷开关 */}
      <button
        type="button"
        className={itemCls}
        onMouseEnter={() => scheduleCloseSub()}
        onClick={props.onToggleAutoSkit}
      >
        <span className="flex items-center gap-2">
          <span className="w-3 text-[#fde047]">{props.autoSkit ? "✓" : ""}</span>
          <span>自动小剧场 / 互动</span>
        </span>
      </button>

      <button
        type="button"
        className={itemCls}
        onMouseEnter={() => scheduleCloseSub()}
        onClick={props.onToggleAlwaysOnTop}
      >
        <span className="flex items-center gap-2">
          <span className="w-3 text-[#fde047]">
            {props.alwaysOnTop ? "✓" : ""}
          </span>
          <span>始终置顶</span>
        </span>
      </button>

      <button
        type="button"
        className={itemCls}
        onMouseEnter={() => scheduleCloseSub()}
        onClick={props.onToggleSfx}
      >
        <span className="flex items-center gap-2">
          <span className="w-3 text-[#fde047]">
            {props.sfxEnabled ? "✓" : ""}
          </span>
          <span>语音与音效</span>
        </span>
      </button>

      {/* 音量滑块 */}
      <div
        className="flex items-center gap-2 px-3 py-1 text-[11px] text-[#e6d5b2]"
        onMouseEnter={() => scheduleCloseSub()}
      >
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

      <button
        type="button"
        className={itemCls}
        onMouseEnter={() => scheduleCloseSub()}
        onClick={() => run(props.onLockClickThrough)}
      >
        <span className="flex items-center gap-2">
          <span>🔒</span>
          <span>锁定穿透（防误触）</span>
        </span>
      </button>
      <button
        type="button"
        className={itemCls}
        onMouseEnter={() => scheduleCloseSub()}
        onClick={() => run(props.onResetPosition)}
      >
        <span className="flex items-center gap-2">
          <span>↩️</span>
          <span>重置到右下角</span>
        </span>
      </button>

      <div className={sepCls} />

      <button
        type="button"
        className={`${itemCls} hover:bg-[#7f1d1d] hover:text-rose-100`}
        onMouseEnter={() => scheduleCloseSub()}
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
