import React, { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { PET_ASSETS, type CharacterId } from "./config/petAssets";
import { PET_DIALOGUES, pickRandom } from "./config/petDialogues";
import {
  clearExternalAssetCache,
  PetCharacter,
} from "./components/PetCharacter";
import { SpeechBubble } from "./components/SpeechBubble";
import { ContextMenu } from "./components/ContextMenu";
import { ConfirmDestroyDialog } from "./components/ConfirmDestroyDialog";
import { usePetStateMachine } from "./hooks/usePetStateMachine";
import { setSfxConfig } from "./utils/soundEngine";

const DRAG_THRESHOLD_PX = 4;

interface PendingPointer {
  who: CharacterId;
  startX: number;
  startY: number;
  dragging: boolean;
}

interface DeleteResult {
  path: string;
  ok: boolean;
  mode: string;
  message: string;
}

const isTauriEnv = () =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export function App() {
  // 用户设置（持久化到 localStorage）
  const [scale, setScale] = useState<number>(() => {
    const saved = Number(localStorage.getItem("pet_scale") || "1");
    return Number.isFinite(saved) && saved >= 0.75 && saved <= 1.5 ? saved : 1;
  });
  const [autoSkit, setAutoSkit] = useState<boolean>(
    () => localStorage.getItem("pet_auto_skit") !== "false",
  );
  const [alwaysOnTop, setAlwaysOnTop] = useState<boolean>(
    () => localStorage.getItem("pet_top") !== "false",
  );
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(
    () => localStorage.getItem("pet_sfx") !== "false",
  );
  const [volume, setVolume] = useState<number>(() => {
    const saved = Number(localStorage.getItem("pet_vol") || "0.75");
    return Number.isFinite(saved) ? Math.max(0, Math.min(1, saved)) : 0.75;
  });
  const [permanentDelete, setPermanentDelete] = useState<boolean>(false);
  const [confirmBeforeDelete, setConfirmBeforeDelete] = useState<boolean>(true);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const [clickThrough, setClickThrough] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ x: 180, y: 260 });
  const [dragHoveringFiles, setDragHoveringFiles] = useState(false);
  const [pendingDestroyPaths, setPendingDestroyPaths] = useState<string[]>([]);

  const {
    mode,
    snapPhase,
    stealPhase,
    banterPhase,
    flexPhase,
    rocketSquish,
    energy,
    enhancedSnap,
    screenShake,
    thanosAction,
    rocketAction,
    thanosBubble,
    rocketBubble,
    showSnapFlash,
    showDustParticles,
    showSparks,
    startDrag,
    endDrag,
    triggerSnap,
    triggerSlash,
    triggerShoot,
    triggerSteal,
    triggerBanter,
    triggerFlex,
    triggerRandomSkit,
    clickRocket,
    fillEnergy,
    showBubble,
    resetToIdle,
  } = usePetStateMachine(autoSkit);

  const pendingRef = useRef<PendingPointer | null>(null);
  const dragIdleTimerRef = useRef<number | null>(null);
  const clickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSfxConfig(sfxEnabled, volume);
    localStorage.setItem("pet_sfx", String(sfxEnabled));
    localStorage.setItem("pet_vol", String(volume));
  }, [sfxEnabled, volume]);

  useEffect(() => {
    localStorage.setItem("pet_auto_skit", String(autoSkit));
  }, [autoSkit]);

  useEffect(() => {
    localStorage.setItem("pet_top", String(alwaysOnTop));
  }, [alwaysOnTop]);

  useEffect(() => {
    localStorage.setItem("pet_scale", String(scale));
  }, [scale]);

  const clearDragIdleTimer = useCallback(() => {
    if (dragIdleTimerRef.current !== null) {
      window.clearTimeout(dragIdleTimerRef.current);
      dragIdleTimerRef.current = null;
    }
  }, []);

  const finishDrag = useCallback(() => {
    clearDragIdleTimer();
    if (pendingRef.current?.dragging) {
      pendingRef.current = null;
      endDrag();
    } else {
      pendingRef.current = null;
    }
  }, [clearDragIdleTimer, endDrag]);

  const executeDestroy = useCallback(
    async (paths: string[]) => {
      if (paths.length === 0) return;
      setPendingDestroyPaths([]);
      triggerSnap({
        force: true,
        customThanosText: permanentDelete
          ? "永久化灰！目标已清除。"
          : pickRandom(PET_DIALOGUES.thanosDestroyDone),
      });

      if (!isTauriEnv()) return;
      try {
        const results = await invoke<DeleteResult[]>("destroy_files", {
          paths,
          permanent: permanentDelete,
        });
        const okCount = results.filter((r) => r.ok).length;
        const fail = results.find((r) => !r.ok);
        if (okCount === 0 && fail) {
          showBubble("thanos", fail.message, "angry");
        } else if (okCount > 0) {
          const suffix = permanentDelete ? "已永久粉碎" : "已移入回收站";
          showBubble("thanos", `完成！${okCount} 个目标${suffix}`, "thanos");
        }
      } catch (err) {
        showBubble("thanos", `摧毁失败：${String(err)}`, "angry");
      }
    },
    [permanentDelete, showBubble, triggerSnap],
  );

  const handleIncomingDestroyPaths = useCallback(
    (paths: string[]) => {
      if (paths.length === 0) return;
      // 永久模式强制弹出二次确认
      if (confirmBeforeDelete || permanentDelete) {
        setPendingDestroyPaths(paths);
      } else {
        void executeDestroy(paths);
      }
    },
    [confirmBeforeDelete, executeDestroy, permanentDelete],
  );

  const handlePickFilesDestroy = useCallback(async () => {
    if (!isTauriEnv()) return;
    try {
      const files = await invoke<string[]>("pick_files_to_destroy");
      handleIncomingDestroyPaths(files);
    } catch {
      // ignore cancel
    }
  }, [handleIncomingDestroyPaths]);

  // 订阅系统托盘事件 & OS 原生文件拖拽到桌宠
  useEffect(() => {
    if (!isTauriEnv()) return;

    const unlisteners: UnlistenFn[] = [];
    let cancelled = false;

    const setup = async () => {
      try {
        const locked = await invoke<boolean>("get_click_through");
        if (!cancelled) setClickThrough(locked);
      } catch {
        // ignore
      }

      const appWindow = getCurrentWindow();

      const u1 = await listen("pet://trigger-skit", () => triggerRandomSkit(true));
      const u2 = await listen("pet://trigger-snap", () => triggerSnap({ force: true }));
      const u2b = await listen("pet://trigger-slash", () => triggerSlash(true));
      const u2c = await listen("pet://trigger-shoot", () => triggerShoot(true));
      const u3 = await listen("pet://trigger-banter", () => triggerBanter(true));
      const u3b = await listen("pet://trigger-flex", () => triggerFlex(true));
      const u3c = await listen("pet://fill-energy", () => fillEnergy());
      const u4 = await listen<boolean>("pet://click-through-changed", (e) => {
        setClickThrough(Boolean(e.payload));
        if (e.payload) setMenuOpen(false);
      });
      const u5 = await appWindow.onMoved(() => {
        if (pendingRef.current?.dragging) {
          clearDragIdleTimer();
          dragIdleTimerRef.current = window.setTimeout(() => {
            finishDrag();
          }, 420);
        }
      });
      const u6 = await appWindow.onDragDropEvent((event) => {
        if (event.payload.type === "over" || event.payload.type === "enter") {
          setDragHoveringFiles(true);
        } else if (event.payload.type === "leave") {
          setDragHoveringFiles(false);
        } else if (event.payload.type === "drop") {
          setDragHoveringFiles(false);
          const dropped = event.payload.paths || [];
          handleIncomingDestroyPaths(dropped);
        }
      });

      const all = [u1, u2, u2b, u2c, u3, u3b, u3c, u4, u5, u6];
      if (cancelled) {
        all.forEach((u) => u());
      } else {
        unlisteners.push(...all);
      }
    };

    void setup();

    return () => {
      cancelled = true;
      unlisteners.forEach((u) => u());
      clearDragIdleTimer();
    };
  }, [
    clearDragIdleTimer,
    fillEnergy,
    finishDrag,
    handleIncomingDestroyPaths,
    triggerBanter,
    triggerFlex,
    triggerRandomSkit,
    triggerShoot,
    triggerSlash,
    triggerSnap,
  ]);

  // 区分单击、双击与拖拽移动
  useEffect(() => {
    const handlePointerMove = async (e: PointerEvent) => {
      const pending = pendingRef.current;
      if (!pending || pending.dragging) return;

      const dx = Math.abs(e.clientX - pending.startX);
      const dy = Math.abs(e.clientY - pending.startY);
      if (dx <= DRAG_THRESHOLD_PX && dy <= DRAG_THRESHOLD_PX) return;

      pending.dragging = true;
      setMenuOpen(false);
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      startDrag(pending.who);

      if (isTauriEnv()) {
        try {
          await getCurrentWindow().startDragging();
        } catch {
          // ignore
        } finally {
          clearDragIdleTimer();
          dragIdleTimerRef.current = window.setTimeout(() => {
            finishDrag();
          }, 180);
        }
      }
    };

    const handlePointerUp = () => {
      const pending = pendingRef.current;
      if (!pending) return;

      if (!pending.dragging) {
        const who = pending.who;
        pendingRef.current = null;

        // 区分单击 vs 双击（双击灭霸挥双刃大刀，双击小浣熊开等离子炮！）
        if (clickTimerRef.current !== null) {
          window.clearTimeout(clickTimerRef.current);
          clickTimerRef.current = null;
          if (who === "thanos") {
            triggerSlash(true);
          } else {
            triggerShoot(true);
          }
          return;
        }

        clickTimerRef.current = window.setTimeout(() => {
          clickTimerRef.current = null;
          if (who === "thanos") {
            triggerSnap();
          } else {
            clickRocket();
          }
        }, 210);
        return;
      }

      finishDrag();
    };

    const handleWindowBlur = () => {
      if (pendingRef.current?.dragging) {
        clearDragIdleTimer();
        dragIdleTimerRef.current = window.setTimeout(() => {
          finishDrag();
        }, 250);
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("blur", handleWindowBlur);
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
    };
  }, [
    clearDragIdleTimer,
    clickRocket,
    finishDrag,
    startDrag,
    triggerShoot,
    triggerSlash,
    triggerSnap,
  ]);

  const handleCharacterPointerDown = useCallback(
    (who: CharacterId) => (e: React.PointerEvent<HTMLDivElement>) => {
      if (clickThrough) return;
      if (e.button === 2) {
        // 右键直接打开暗金功能菜单
        e.preventDefault();
        e.stopPropagation();
        setMenuPos({ x: e.clientX, y: e.clientY });
        setMenuOpen(true);
        return;
      }
      if (e.button !== 0) return;
      setMenuOpen(false);
      e.preventDefault();
      pendingRef.current = {
        who,
        startX: e.clientX,
        startY: e.clientY,
        dragging: false,
      };
    },
    [clickThrough],
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (clickThrough) return;
      setMenuPos({ x: e.clientX, y: e.clientY });
      setMenuOpen(true);
    },
    [clickThrough],
  );

  const handleSetScale = useCallback((nextScale: number) => {
    setScale(nextScale);
    if (isTauriEnv()) {
      void invoke("set_window_scale", { scale: nextScale });
    }
  }, []);

  const handleToggleAlwaysOnTop = useCallback(() => {
    setAlwaysOnTop((prev) => {
      const next = !prev;
      if (isTauriEnv()) {
        void invoke("set_always_on_top", { enabled: next });
      }
      return next;
    });
  }, []);

  // 灭霸动画类
  let thanosAnimClass = "animate-breathe-slow";
  if (mode === "drag") {
    thanosAnimClass = "animate-thanos-calm-drag";
  } else if (mode === "snap" && snapPhase === "charge") {
    thanosAnimClass = "animate-thanos-charge";
  } else if (mode === "slash") {
    thanosAnimClass = "animate-thanos-slash";
  } else if (mode === "steal" && stealPhase === "shock") {
    thanosAnimClass = "animate-thanos-shock";
  } else if (
    mode === "banter" &&
    (banterPhase === "thanos" || banterPhase === "warn")
  ) {
    thanosAnimClass = "animate-thanos-darken";
  }

  // 小浣熊动画类
  let rocketAnimClass = "animate-breathe-bouncy";
  let rocketWrapperTransform = "translateX(0px)";
  if (mode === "drag") {
    rocketAnimClass = "animate-rocket-shake";
  } else if (mode === "snap" && snapPhase === "dust") {
    rocketAnimClass = "animate-rocket-dust";
  } else if (mode === "snap" && snapPhase === "recover") {
    rocketAnimClass = "animate-rocket-pop-back";
  } else if (mode === "steal" && stealPhase === "approach") {
    rocketAnimClass = "animate-rocket-sneak";
    rocketWrapperTransform = "translateX(-64px)";
  } else if (mode === "steal" && stealPhase === "shock") {
    rocketAnimClass = "animate-rocket-shake";
    rocketWrapperTransform = "translateX(-64px)";
  } else if (mode === "banter" && banterPhase === "rocket") {
    rocketAnimClass = "animate-rocket-hop";
  } else if (mode === "shoot") {
    rocketAnimClass = "animate-rocket-recoil";
  } else if (mode === "flex" && flexPhase === "rocket") {
    rocketAnimClass = "animate-rocket-squish";
  } else if (rocketSquish) {
    rocketAnimClass = "animate-rocket-squish";
  }

  const isEnergyFull = energy >= 100;
  const isEnergyReady = energy >= 50;

  return (
    <main
      onContextMenu={handleContextMenu}
      className={`relative h-screen w-screen overflow-hidden bg-transparent select-none pointer-events-none ${
        screenShake ? "animate-screen-shake" : ""
      }`}
    >
      {/* 响指白光/紫金闪烁层 */}
      {showSnapFlash && (
        <div
          className={`pointer-events-none fixed inset-0 z-40 rounded-2xl animate-snap-flash ${
            enhancedSnap
              ? "bg-gradient-to-tr from-purple-300/90 via-yellow-100/95 to-white/95"
              : "bg-white/90"
          }`}
          aria-hidden="true"
        />
      )}

      {/* 拖入文件高亮提示区 */}
      {dragHoveringFiles && (
        <div className="pointer-events-none fixed inset-x-10 bottom-3 z-40 flex items-center justify-center rounded-xl border-2 border-dashed border-[#fde047] bg-[#2a123d]/80 px-4 py-2 text-[12px] font-bold text-[#fef08a] shadow-[0_0_24px_rgba(192,132,252,0.75)] backdrop-blur-sm">
          {permanentDelete
            ? "⚠️ 松开鼠标，用响指永久粉碎目标！"
            : "✨ 松开鼠标，用响指将目标移至回收站"}
        </div>
      )}

      {/* 双人舞台：严格呈现 8ft 灭霸 vs 3ft 小浣熊的显著体型差距（约 2.35 : 1） */}
      <div
        className="relative h-full w-full flex items-end justify-end pr-8 pb-6 origin-bottom-right"
        style={{ transform: `scale(${scale})` }}
      >
        {/* 灭霸区域（左侧高大威武 Titan：232px 高！） */}
        <div className="relative flex flex-col items-center justify-end w-[235px] mr-[-20px]">
          <div className="absolute bottom-[254px] left-1/2 -translate-x-1/2 w-[200px] flex justify-center">
            <SpeechBubble bubble={thanosBubble} align="center" />
          </div>

          <PetCharacter
            key={`thanos-${reloadNonce}`}
            character="thanos"
            name="灭霸 (Thanos)"
            src={PET_ASSETS.thanos[thanosAction]}
            idleSrc={PET_ASSETS.thanos.idle}
            className="w-[232px] h-[232px]"
            animationClass={thanosAnimClass}
            showChargeAura={
              (mode === "snap" && snapPhase === "charge") ||
              (mode === "banter" && banterPhase === "warn") ||
              (mode === "flex" && flexPhase === "thanos") ||
              mode === "slash"
            }
            showSparks={showSparks}
            onPointerDown={handleCharacterPointerDown("thanos")}
          />

          {/* 雷克顿风暗金六宝石能量条（满 50 可触发强化宇宙响指） */}
          <div className="pointer-events-auto relative mt-[-6px] flex flex-col items-center select-none">
            <div className="relative h-[9px] w-[142px] overflow-hidden rounded-full border border-[#c99a44] bg-[#16101c]/90 shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
              <div
                className={`h-full transition-all duration-300 ${
                  isEnergyFull
                    ? "bg-gradient-to-r from-[#a855f7] via-[#fde047] to-[#f43f5e] animate-pulse"
                    : isEnergyReady
                      ? "bg-gradient-to-r from-[#9333ea] to-[#facc15]"
                      : "bg-gradient-to-r from-[#6b5328] to-[#c99a44]"
                }`}
                style={{ width: `${energy}%` }}
              />
              {/* 50% 强化响指刻度线 */}
              <div className="absolute left-1/2 top-0 h-full w-[1.5px] bg-[#16101c]/90" />
            </div>
            <div
              className={`mt-[2px] text-[9px] font-bold tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                isEnergyFull
                  ? "text-[#fde047]"
                  : isEnergyReady
                    ? "text-[#e9d5ff]"
                    : "text-[#d4b882]"
              }`}
            >
              宝石能量 {energy}
              {isEnergyFull ? " · 满能" : isEnergyReady ? " · 可强化" : ""}
            </div>
          </div>
        </div>

        {/* 小浣熊区域（右侧小巧暴躁伙伴：仅 98px 高，形成鲜明身高差！） */}
        <div
          className="relative flex flex-col items-center justify-end w-[112px] mb-[14px] transition-transform duration-500 ease-out z-10"
          style={{ transform: rocketWrapperTransform }}
        >
          <div className="absolute bottom-[104px] left-1/2 -translate-x-1/2 w-[166px] flex justify-center">
            <SpeechBubble bubble={rocketBubble} align="center" />
          </div>

          <PetCharacter
            key={`rocket-${reloadNonce}`}
            character="rocket"
            name="小浣熊 (Rocket)"
            src={PET_ASSETS.rocket[rocketAction]}
            idleSrc={PET_ASSETS.rocket.idle}
            className="w-[100px] h-[98px]"
            animationClass={rocketAnimClass}
            showDustParticles={showDustParticles}
            onPointerDown={handleCharacterPointerDown("rocket")}
          />
        </div>
      </div>

      {/* 雷克顿风暗金右键完整功能菜单 */}
      <ContextMenu
        open={menuOpen}
        x={menuPos.x}
        y={menuPos.y}
        onClose={() => setMenuOpen(false)}
        scale={scale}
        autoSkit={autoSkit}
        alwaysOnTop={alwaysOnTop}
        sfxEnabled={sfxEnabled}
        volume={volume}
        permanentDelete={permanentDelete}
        confirmBeforeDelete={confirmBeforeDelete}
        onSnap={() => triggerSnap({ force: true })}
        onSlash={() => triggerSlash(true)}
        onShoot={() => triggerShoot(true)}
        onSteal={() => triggerSteal(true)}
        onBanter={() => triggerBanter(true)}
        onFlex={() => triggerFlex(true)}
        onIdle={resetToIdle}
        onPickFilesDestroy={() => void handlePickFilesDestroy()}
        onTogglePermanent={() => setPermanentDelete((p) => !p)}
        onToggleConfirmDelete={() => setConfirmBeforeDelete((c) => !c)}
        onFillEnergy={fillEnergy}
        onOpenFolder={(kind) => {
          if (isTauriEnv()) void invoke("open_local_folder", { kind });
        }}
        onReloadAssets={() => {
          clearExternalAssetCache();
          setReloadNonce((n) => n + 1);
        }}
        onSetScale={handleSetScale}
        onToggleAutoSkit={() => setAutoSkit((v) => !v)}
        onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
        onToggleSfx={() => setSfxEnabled((v) => !v)}
        onChangeVolume={setVolume}
        onLockClickThrough={() => {
          if (isTauriEnv()) void invoke("set_click_through", { enabled: true });
        }}
        onResetPosition={() => {
          if (isTauriEnv()) void invoke("reset_window_position");
        }}
        onExit={() => {
          if (isTauriEnv()) void invoke("exit_app");
        }}
      />

      {/* 文件摧毁确认弹窗 */}
      <ConfirmDestroyDialog
        paths={pendingDestroyPaths}
        permanent={permanentDelete}
        empowered={energy >= 50}
        onConfirm={() => void executeDestroy(pendingDestroyPaths)}
        onCancel={() => setPendingDestroyPaths([])}
      />

      {/* 穿透锁定提示 */}
      {clickThrough && (
        <div className="pointer-events-none fixed bottom-1 left-1/2 -translate-x-1/2 z-50 rounded-full bg-black/60 px-2.5 py-0.5 text-[9px] font-medium tracking-wide text-white/90 backdrop-blur-sm border border-white/15">
          已锁定穿透 · 右键托盘恢复交互
        </div>
      )}
    </main>
  );
}

export default App;
