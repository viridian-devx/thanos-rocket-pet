import React, { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  getAssetDisplayPath,
  getAssetFileName,
  isVideoAsset,
  type CharacterId,
} from "../config/petAssets";

/**
 * 缓存 exe 同级外置素材查询结果，避免重复 IPC 调用
 * - undefined: 未查询
 * - null: 外置目录也没有该文件
 * - string: data URI
 */
const externalAssetCache = new Map<string, string | null>();

export function clearExternalAssetCache() {
  externalAssetCache.clear();
}

async function tryLoadExternalAsset(path: string): Promise<string | null> {
  const fileName = getAssetFileName(path);
  if (externalAssetCache.has(fileName)) {
    return externalAssetCache.get(fileName) ?? null;
  }

  try {
    const isTauri =
      typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
    if (!isTauri) {
      externalAssetCache.set(fileName, null);
      return null;
    }
    const dataUrl = await invoke<string | null>("load_external_asset", {
      fileName,
    });
    externalAssetCache.set(fileName, dataUrl ?? null);
    return dataUrl ?? null;
  } catch {
    externalAssetCache.set(fileName, null);
    return null;
  }
}

interface PetCharacterProps {
  character: CharacterId;
  name: string;
  src: string;
  idleSrc: string;
  className?: string;
  animationClass?: string;
  showChargeAura?: boolean;
  showSparks?: boolean;
  showDustParticles?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

const DUST_PARTICLES = [
  { x: "-14px", y: "-38px", delay: "0s", size: 6, color: "#c4b5fd" },
  { x: "18px", y: "-52px", delay: "0.08s", size: 5, color: "#d4d4d8" },
  { x: "4px", y: "-64px", delay: "0.14s", size: 4, color: "#a1a1aa" },
  { x: "-26px", y: "-26px", delay: "0.05s", size: 5, color: "#e4e4e7" },
  { x: "28px", y: "-32px", delay: "0.18s", size: 6, color: "#71717a" },
  { x: "12px", y: "-46px", delay: "0.24s", size: 4, color: "#fde68a" },
  { x: "-6px", y: "-58px", delay: "0.12s", size: 5, color: "#a1a1aa" },
  { x: "22px", y: "-18px", delay: "0.22s", size: 4, color: "#d4d4d8" },
  { x: "-20px", y: "-48px", delay: "0.3s", size: 5, color: "#71717a" },
  { x: "0px", y: "-70px", delay: "0.2s", size: 3, color: "#f4f4f5" },
];

const SPARKS = [
  { x: "-22px", y: "-18px", rot: "-25deg", delay: "0s" },
  { x: "24px", y: "-24px", rot: "30deg", delay: "0.05s" },
  { x: "28px", y: "4px", rot: "70deg", delay: "0.1s" },
  { x: "-16px", y: "-34px", rot: "-55deg", delay: "0.08s" },
  { x: "16px", y: "-36px", rot: "45deg", delay: "0.03s" },
  { x: "6px", y: "10px", rot: "110deg", delay: "0.12s" },
];

export const PetCharacter: React.FC<PetCharacterProps> = ({
  character,
  name,
  src,
  idleSrc,
  className = "",
  animationClass = "",
  showChargeAura = false,
  showSparks = false,
  showDustParticles = false,
  onPointerDown,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);
  const [stage, setStage] = useState<"primary" | "primary-ext" | "idle" | "idle-ext" | "missing">("primary");

  useEffect(() => {
    setStage("primary");
    setResolvedSrc(src);
  }, [src, idleSrc]);

  const handleLoadError = () => {
    const isAlreadyIdle = src === idleSrc;

    if (stage === "primary") {
      setStage("primary-ext");
      void tryLoadExternalAsset(src).then((ext) => {
        if (ext) {
          setResolvedSrc(ext);
          return;
        }
        if (!isAlreadyIdle) {
          setStage("idle");
          setResolvedSrc(idleSrc);
        } else {
          setStage("missing");
        }
      });
      return;
    }

    if (stage === "primary-ext") {
      if (!isAlreadyIdle) {
        setStage("idle");
        setResolvedSrc(idleSrc);
      } else {
        setStage("missing");
      }
      return;
    }

    if (stage === "idle") {
      setStage("idle-ext");
      void tryLoadExternalAsset(idleSrc).then((ext) => {
        if (ext) {
          setResolvedSrc(ext);
        } else {
          setStage("missing");
        }
      });
      return;
    }

    setStage("missing");
  };

  const isVideo = stage !== "missing" && isVideoAsset(resolvedSrc);
  const idleHint = getAssetDisplayPath(idleSrc);
  const accentBorder =
    character === "thanos"
      ? "border-purple-400/80 bg-purple-950/60 text-purple-100"
      : "border-amber-400/80 bg-amber-950/60 text-amber-100";

  return (
    <div
      onPointerDown={onPointerDown}
      className={`relative flex items-end justify-center select-none pointer-events-auto cursor-grab active:cursor-grabbing ${className}`}
    >
      {/* 灭霸响指蓄力紫金光环 */}
      {showChargeAura && (
        <div
          className="pointer-events-none absolute inset-x-1 bottom-2 top-4 rounded-full animate-gauntlet-aura"
          aria-hidden="true"
        />
      )}

      {/* 偷手套火花特效 */}
      {showSparks && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
          {SPARKS.map((spark, idx) => (
            <span
              key={idx}
              className="absolute block h-1 w-4 rounded-full bg-gradient-to-r from-amber-300 via-yellow-100 to-orange-500 shadow-[0_0_8px_#facc15] animate-spark-burst"
              style={
                {
                  "--tx": spark.x,
                  "--ty": spark.y,
                  "--rot": spark.rot,
                  animationDelay: spark.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 小浣熊化灰粒子特效 */}
      {showDustParticles && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
          {DUST_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="absolute rounded-full animate-ash-float"
              style={
                {
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: p.color,
                  "--dx": p.x,
                  "--dy": p.y,
                  animationDelay: p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 角色本体渲染 */}
      <div className={`relative w-full h-full flex items-end justify-center ${animationClass}`}>
        {stage === "missing" ? (
          <div
            className={`w-[92%] h-[88%] rounded-2xl border-2 border-dashed px-2.5 py-2 flex flex-col items-center justify-center text-center shadow-lg backdrop-blur-sm select-none pointer-events-auto ${accentBorder}`}
          >
            <div className="text-xs font-bold tracking-wide mb-1">{name}</div>
            <div className="text-[10px] leading-snug opacity-95 break-all">
              请放入
              <br />
              <span className="font-mono font-semibold text-white/95">
                {idleHint}
              </span>
            </div>
            <div className="mt-1 text-[9px] opacity-70">
              支持 PNG / APNG / GIF / WebM
            </div>
          </div>
        ) : isVideo ? (
          <video
            src={resolvedSrc}
            autoPlay
            loop
            muted
            playsInline
            draggable={false}
            onError={handleLoadError}
            className="w-full h-full object-contain object-bottom select-none pointer-events-auto drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
          />
        ) : (
          <img
            src={resolvedSrc}
            alt={name}
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            onError={handleLoadError}
            className="w-full h-full object-contain object-bottom select-none pointer-events-auto drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
          />
        )}
      </div>
    </div>
  );
}
