import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CharacterId,
  RocketAction,
  ThanosAction,
} from "../config/petAssets";
import { PET_DIALOGUES, pickRandom } from "../config/petDialogues";
import {
  playBladeSlashSound,
  playClickPopSound,
  playDustSound,
  playEnergyChargeSound,
  playLaserSound,
  playSnapSound,
} from "../utils/soundEngine";

export type PetMode =
  | "idle"
  | "drag"
  | "snap"
  | "slash"
  | "shoot"
  | "steal"
  | "banter"
  | "flex"
  | "rocketClick";

export type SnapPhase = "none" | "charge" | "flash" | "dust" | "recover";
export type StealPhase = "none" | "approach" | "shock" | "retreat";
export type BanterPhase = "none" | "rocket" | "thanos" | "warn";
export type FlexPhase = "none" | "thanos" | "rocket";

export type BubbleVariant = "default" | "thanos" | "rocket" | "angry" | "meme";

export interface BubbleState {
  id: number;
  text: string;
  variant: BubbleVariant;
}

const MODE_PRIORITY: Record<PetMode, number> = {
  idle: 0,
  rocketClick: 1,
  shoot: 2,
  steal: 2,
  banter: 2,
  flex: 2,
  slash: 3,
  snap: 3,
  drag: 4,
};

const SKIT_MIN_MS = 25_000;
const SKIT_MAX_MS = 45_000;

function randomSkitDelay(): number {
  return SKIT_MIN_MS + Math.random() * (SKIT_MAX_MS - SKIT_MIN_MS);
}

export function usePetStateMachine(autoSkitEnabled = true) {
  const [mode, setMode] = useState<PetMode>("idle");
  const [snapPhase, setSnapPhase] = useState<SnapPhase>("none");
  const [stealPhase, setStealPhase] = useState<StealPhase>("none");
  const [banterPhase, setBanterPhase] = useState<BanterPhase>("none");
  const [flexPhase, setFlexPhase] = useState<FlexPhase>("none");
  const [dragTarget, setDragTarget] = useState<CharacterId | null>(null);
  const [rocketSquish, setRocketSquish] = useState(false);
  const [energy, setEnergy] = useState(25);
  const [enhancedSnap, setEnhancedSnap] = useState(false);
  const [screenShake, setScreenShake] = useState(false);

  const [thanosBubble, setThanosBubble] = useState<BubbleState | null>(null);
  const [rocketBubble, setRocketBubble] = useState<BubbleState | null>(null);

  const modeRef = useRef<PetMode>("idle");
  const energyRef = useRef(25);
  const autoSkitRef = useRef(autoSkitEnabled);
  const bubbleSeqRef = useRef(0);
  const activeTimersRef = useRef<number[]>([]);
  const skitTimerRef = useRef<number | null>(null);
  const isUnmountedRef = useRef(false);

  useEffect(() => {
    autoSkitRef.current = autoSkitEnabled;
  }, [autoSkitEnabled]);

  const setEnergySync = useCallback((updater: number | ((prev: number) => number)) => {
    const next =
      typeof updater === "function" ? updater(energyRef.current) : updater;
    const clamped = Math.max(0, Math.min(100, Math.round(next)));
    energyRef.current = clamped;
    setEnergy(clamped);
  }, []);

  const setModeSync = useCallback((next: PetMode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const clearActionTimers = useCallback(() => {
    for (const id of activeTimersRef.current) {
      window.clearTimeout(id);
    }
    activeTimersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      activeTimersRef.current = activeTimersRef.current.filter((t) => t !== id);
      if (!isUnmountedRef.current) {
        fn();
      }
    }, delayMs);
    activeTimersRef.current.push(id);
    return id;
  }, []);

  const triggerShake = useCallback(
    (ms = 360) => {
      setScreenShake(true);
      schedule(() => setScreenShake(false), ms);
    },
    [schedule],
  );

  const showBubble = useCallback(
    (who: CharacterId, text: string, variant: BubbleVariant) => {
      bubbleSeqRef.current += 1;
      const bubble: BubbleState = {
        id: bubbleSeqRef.current,
        text,
        variant,
      };
      if (who === "thanos") {
        setThanosBubble(bubble);
      } else {
        setRocketBubble(bubble);
      }
    },
    [],
  );

  const resetToIdle = useCallback(() => {
    clearActionTimers();
    setModeSync("idle");
    setSnapPhase("none");
    setStealPhase("none");
    setBanterPhase("none");
    setFlexPhase("none");
    setDragTarget(null);
    setRocketSquish(false);
    setEnhancedSnap(false);
    setScreenShake(false);
    setThanosBubble(null);
    setRocketBubble(null);
  }, [clearActionTimers, setModeSync]);

  const canEnter = useCallback((next: PetMode, force = false): boolean => {
    if (force) return true;
    const current = modeRef.current;
    if (current === "idle") return true;
    return MODE_PRIORITY[next] > MODE_PRIORITY[current];
  }, []);

  /**
   * 一键拉满六宝石能量 (100)
   */
  const fillEnergy = useCallback(() => {
    setEnergySync(100);
    playEnergyChargeSound();
    showBubble("thanos", pickRandom(PET_DIALOGUES.thanosEnergyFull), "thanos");
    schedule(() => {
      if (modeRef.current === "idle") {
        setThanosBubble(null);
      }
    }, 2000);
  }, [schedule, setEnergySync, showBubble]);

  /**
   * 灭霸响指彩蛋（能量 ≥ 50 自动消耗 50 释放强化宇宙响指 + 震屏）
   */
  const triggerSnap = useCallback(
    (opts?: { customThanosText?: string; force?: boolean }) => {
      const force = Boolean(opts?.force);
      if (!force && !canEnter("snap")) return;
      clearActionTimers();
      setStealPhase("none");
      setBanterPhase("none");
      setFlexPhase("none");
      setDragTarget(null);
      setRocketSquish(false);
      setRocketBubble(null);

      const isEmpowered = energyRef.current >= 50;
      if (isEmpowered) {
        setEnergySync((e) => e - 50);
      } else {
        setEnergySync((e) => e + 10);
      }

      setEnhancedSnap(isEmpowered);
      setModeSync("snap");
      setSnapPhase("charge");
      showBubble(
        "thanos",
        opts?.customThanosText ||
          (isEmpowered
            ? pickRandom(PET_DIALOGUES.thanosEnhancedSnap)
            : pickRandom(PET_DIALOGUES.thanosSnapCharge)),
        "thanos",
      );

      schedule(() => {
        setSnapPhase("flash");
        playSnapSound(isEmpowered);
        if (isEmpowered) triggerShake(420);
        setThanosBubble(null);

        schedule(() => {
          setSnapPhase("dust");
          playDustSound();

          schedule(() => {
            setSnapPhase("recover");
            showBubble(
              "rocket",
              pickRandom(PET_DIALOGUES.rocketSnapRecover),
              "angry",
            );

            schedule(() => {
              resetToIdle();
            }, 2000);
          }, 1500);
        }, 200);
      }, 500);
    },
    [
      canEnter,
      clearActionTimers,
      resetToIdle,
      schedule,
      setEnergySync,
      setModeSync,
      showBubble,
      triggerShake,
    ],
  );

  /**
   * 灭霸双刃大刀挥斩（终局之战新动作 + 震屏 + 破风音效 + +15 能量）
   */
  const triggerSlash = useCallback(
    (force = false) => {
      if (!force && !canEnter("slash")) return;
      clearActionTimers();
      setSnapPhase("none");
      setStealPhase("none");
      setBanterPhase("none");
      setFlexPhase("none");
      setDragTarget(null);
      setRocketSquish(false);
      setRocketBubble(null);

      setEnergySync((e) => e + 15);
      setModeSync("slash");
      playBladeSlashSound();
      triggerShake(320);
      showBubble("thanos", pickRandom(PET_DIALOGUES.thanosSlash), "angry");

      schedule(() => {
        resetToIdle();
      }, 1600);
    },
    [
      canEnter,
      clearActionTimers,
      resetToIdle,
      schedule,
      setEnergySync,
      setModeSync,
      showBubble,
      triggerShake,
    ],
  );

  /**
   * 小浣熊开炮炫技（等离子炮射击 + 激光音效 + +10 能量）
   */
  const triggerShoot = useCallback(
    (force = false) => {
      if (!force && !canEnter("shoot")) return;
      clearActionTimers();
      setSnapPhase("none");
      setStealPhase("none");
      setBanterPhase("none");
      setFlexPhase("none");
      setDragTarget(null);
      setRocketSquish(false);
      setThanosBubble(null);

      setEnergySync((e) => e + 10);
      setModeSync("shoot");
      playLaserSound();
      showBubble("rocket", pickRandom(PET_DIALOGUES.rocketShoot), "rocket");

      schedule(() => {
        resetToIdle();
      }, 1700);
    },
    [
      canEnter,
      clearActionTimers,
      resetToIdle,
      schedule,
      setEnergySync,
      setModeSync,
      showBubble,
    ],
  );

  /**
   * 偷手套小剧场
   */
  const triggerSteal = useCallback(
    (force = false) => {
      if (!force && !canEnter("steal")) return;
      clearActionTimers();
      setSnapPhase("none");
      setBanterPhase("none");
      setFlexPhase("none");
      setDragTarget(null);
      setRocketSquish(false);
      setThanosBubble(null);
      setRocketBubble(null);

      setEnergySync((e) => e + 10);
      setModeSync("steal");
      setStealPhase("approach");

      schedule(() => {
        setStealPhase("shock");
        playClickPopSound();
        showBubble("thanos", pickRandom(PET_DIALOGUES.thanosStealShock), "angry");

        schedule(() => {
          setStealPhase("retreat");
          setThanosBubble(null);
          showBubble(
            "rocket",
            pickRandom(PET_DIALOGUES.rocketStealRetreat),
            "rocket",
          );

          schedule(() => {
            resetToIdle();
          }, 2100);
        }, 700);
      }, 850);
    },
    [
      canEnter,
      clearActionTimers,
      resetToIdle,
      schedule,
      setEnergySync,
      setModeSync,
      showBubble,
    ],
  );

  /**
   * “灭建国”玩梗对话剧本
   */
  const triggerBanter = useCallback(
    (force = false) => {
      const current = modeRef.current;
      if ((current === "drag" || current === "snap") && !force) return;
      if (!force && !canEnter("banter") && current !== "steal") return;

      clearActionTimers();
      setSnapPhase("none");
      setStealPhase("none");
      setFlexPhase("none");
      setDragTarget(null);
      setRocketSquish(false);
      setThanosBubble(null);
      setRocketBubble(null);

      setEnergySync((e) => e + 12);
      setModeSync("banter");
      setBanterPhase("rocket");
      playClickPopSound();
      showBubble("rocket", PET_DIALOGUES.banterMeme.rocketLine, "meme");

      schedule(() => {
        setBanterPhase("thanos");
        setRocketBubble(null);
        showBubble("thanos", PET_DIALOGUES.banterMeme.thanosLine, "angry");

        schedule(() => {
          setBanterPhase("warn");
          showBubble("thanos", PET_DIALOGUES.banterMeme.warnLine, "thanos");

          schedule(() => {
            resetToIdle();
          }, 950);
        }, 2000);
      }, 1800);
    },
    [
      canEnter,
      clearActionTimers,
      resetToIdle,
      schedule,
      setEnergySync,
      setModeSync,
      showBubble,
    ],
  );

  /**
   * 炫耀宝石 / 双人比帅新动作
   */
  const triggerFlex = useCallback(
    (force = false) => {
      const current = modeRef.current;
      if ((current === "drag" || current === "snap") && !force) return;
      if (!force && current !== "idle") return;

      clearActionTimers();
      setSnapPhase("none");
      setStealPhase("none");
      setBanterPhase("none");
      setDragTarget(null);
      setRocketSquish(false);
      setThanosBubble(null);
      setRocketBubble(null);

      setEnergySync((e) => e + 12);
      setModeSync("flex");
      setFlexPhase("thanos");
      playEnergyChargeSound();
      showBubble(
        "thanos",
        pickRandom(PET_DIALOGUES.flexCombo.thanosLines),
        "thanos",
      );

      schedule(() => {
        setFlexPhase("rocket");
        setThanosBubble(null);
        showBubble(
          "rocket",
          pickRandom(PET_DIALOGUES.flexCombo.rocketLines),
          "rocket",
        );

        schedule(() => {
          resetToIdle();
        }, 2100);
      }, 1700);
    },
    [
      clearActionTimers,
      resetToIdle,
      schedule,
      setEnergySync,
      setModeSync,
      showBubble,
    ],
  );

  /**
   * 立即触发随机小剧场（五选一）
   */
  const triggerRandomSkit = useCallback(
    (fromTray = false) => {
      if (!fromTray && modeRef.current !== "idle") return;
      if (fromTray && modeRef.current === "drag") return;

      const roll = Math.random();
      if (roll < 0.25) triggerSteal(fromTray);
      else if (roll < 0.5) triggerBanter(fromTray);
      else if (roll < 0.7) triggerFlex(fromTray);
      else if (roll < 0.85) triggerSlash(fromTray);
      else triggerShoot(fromTray);
    },
    [triggerBanter, triggerFlex, triggerShoot, triggerSlash, triggerSteal],
  );

  /**
   * 单击小浣熊：随机傲娇吐槽 + 敬礼眨眼 + Q 弹 + +8 能量
   */
  const clickRocket = useCallback(() => {
    const current = modeRef.current;
    if (current !== "idle" && current !== "rocketClick") return;

    clearActionTimers();
    setEnergySync((e) => e + 8);
    setModeSync("rocketClick");
    setRocketSquish(false);
    setThanosBubble(null);
    playClickPopSound();
    showBubble("rocket", pickRandom(PET_DIALOGUES.rocketClick), "rocket");

    window.requestAnimationFrame(() => {
      if (!isUnmountedRef.current) setRocketSquish(true);
    });

    schedule(() => setRocketSquish(false), 450);
    schedule(() => resetToIdle(), 2200);
  }, [clearActionTimers, resetToIdle, schedule, setEnergySync, setModeSync, showBubble]);

  const startDrag = useCallback(
    (who: CharacterId) => {
      clearActionTimers();
      setSnapPhase("none");
      setStealPhase("none");
      setBanterPhase("none");
      setFlexPhase("none");
      setRocketSquish(false);

      setModeSync("drag");
      setDragTarget(who);

      if (who === "rocket") {
        setThanosBubble(null);
        showBubble("rocket", pickRandom(PET_DIALOGUES.rocketDrag), "angry");
      } else {
        setRocketBubble(null);
        showBubble("thanos", pickRandom(PET_DIALOGUES.thanosDrag), "thanos");
      }
    },
    [clearActionTimers, setModeSync, showBubble],
  );

  const endDrag = useCallback(() => {
    if (modeRef.current !== "drag") return;
    resetToIdle();
  }, [resetToIdle]);

  // 自动随机小剧场调度（受右键菜单开关控制）
  useEffect(() => {
    isUnmountedRef.current = false;

    const scheduleNextSkit = () => {
      if (skitTimerRef.current !== null) {
        window.clearTimeout(skitTimerRef.current);
      }
      skitTimerRef.current = window.setTimeout(() => {
        if (isUnmountedRef.current) return;
        if (autoSkitRef.current && modeRef.current === "idle") {
          triggerRandomSkit(false);
        }
        scheduleNextSkit();
      }, randomSkitDelay());
    };

    scheduleNextSkit();

    return () => {
      isUnmountedRef.current = true;
      if (skitTimerRef.current !== null) {
        window.clearTimeout(skitTimerRef.current);
        skitTimerRef.current = null;
      }
      clearActionTimers();
    };
  }, [clearActionTimers, triggerRandomSkit]);

  // 派生动作（完整覆盖 13 张 3D 渲染动作）
  let thanosAction: ThanosAction = "idle";
  if (mode === "drag") {
    thanosAction = "drag";
  } else if (
    (mode === "snap" &&
      (snapPhase === "charge" || snapPhase === "flash" || snapPhase === "dust")) ||
    (mode === "banter" && banterPhase === "warn")
  ) {
    thanosAction = "snap";
  } else if (mode === "banter" && banterPhase === "thanos") {
    thanosAction = "glare";
  } else if (mode === "flex") {
    thanosAction = "flex";
  } else if (mode === "slash") {
    thanosAction = "slash";
  }

  let rocketAction: RocketAction = "idle";
  if (mode === "drag") {
    rocketAction = "drag";
  } else if (mode === "snap" && snapPhase === "dust") {
    rocketAction = "dust";
  } else if (
    mode === "steal" &&
    (stealPhase === "approach" || stealPhase === "shock")
  ) {
    rocketAction = "steal";
  } else if (mode === "banter" && banterPhase === "rocket") {
    rocketAction = "laugh";
  } else if (
    (mode === "flex" && flexPhase === "rocket") ||
    mode === "rocketClick"
  ) {
    rocketAction = "salute";
  } else if (mode === "shoot") {
    rocketAction = "shoot";
  }

  return {
    mode,
    snapPhase,
    stealPhase,
    banterPhase,
    flexPhase,
    dragTarget,
    rocketSquish,
    energy,
    enhancedSnap,
    screenShake,
    thanosAction,
    rocketAction,
    thanosBubble,
    rocketBubble,
    showSnapFlash: mode === "snap" && snapPhase === "flash",
    showDustParticles: mode === "snap" && snapPhase === "dust",
    showSparks: mode === "steal" && stealPhase === "shock",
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
  };
}
