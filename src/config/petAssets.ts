/**
 * 角色真图素材路径映射表
 *
 * 所有素材默认存放在：public/assets/pets/
 * 支持格式：.png / .apng / .gif / .webp / .webm（.webm 会自动使用 <video> 渲染透明底动图）
 *
 * 当前已内置基于 Three.js 3D 建模渲染的 13 张高清透明底 RGBA 素材：
 * - 灭霸 (6 动作)：idle / drag / snap / glare / flex / slash
 * - 小浣熊 (7 动作)：idle / drag / steal / dust / laugh / salute / shoot
 */

export type CharacterId = "thanos" | "rocket";
export type ThanosAction =
  | "idle"
  | "drag"
  | "snap"
  | "glare"
  | "flex"
  | "slash";
export type RocketAction =
  | "idle"
  | "drag"
  | "steal"
  | "dust"
  | "laugh"
  | "salute"
  | "shoot";

export const PET_ASSET_BASE = "/assets/pets";

export const PET_ASSETS = {
  thanos: {
    idle: `${PET_ASSET_BASE}/thanos-idle.png`,
    drag: `${PET_ASSET_BASE}/thanos-drag.png`,
    snap: `${PET_ASSET_BASE}/thanos-snap.png`,
    glare: `${PET_ASSET_BASE}/thanos-glare.png`,
    flex: `${PET_ASSET_BASE}/thanos-flex.png`,
    slash: `${PET_ASSET_BASE}/thanos-slash.png`,
  },
  rocket: {
    idle: `${PET_ASSET_BASE}/rocket-idle.png`,
    drag: `${PET_ASSET_BASE}/rocket-drag.png`,
    steal: `${PET_ASSET_BASE}/rocket-steal.png`,
    dust: `${PET_ASSET_BASE}/rocket-dust.png`,
    laugh: `${PET_ASSET_BASE}/rocket-laugh.png`,
    salute: `${PET_ASSET_BASE}/rocket-salute.png`,
    shoot: `${PET_ASSET_BASE}/rocket-shoot.png`,
  },
} as const;

export function getAssetFileName(path: string): string {
  const parts = path.split("/");
  return parts[parts.length - 1] || path;
}

export function getAssetDisplayPath(path: string): string {
  const clean = path.startsWith("/") ? path.slice(1) : path;
  return `public/${clean}`;
}

export function isVideoAsset(src: string): boolean {
  const normalized = src.toLowerCase();
  if (normalized.startsWith("data:video/webm")) {
    return true;
  }
  const withoutQuery = normalized.split("?")[0].split("#")[0];
  return withoutQuery.endsWith(".webm");
}
