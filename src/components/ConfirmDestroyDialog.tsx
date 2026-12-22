import React from "react";

interface ConfirmDestroyDialogProps {
  paths: string[];
  permanent: boolean;
  empowered: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function baseName(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

export const ConfirmDestroyDialog: React.FC<ConfirmDestroyDialogProps> = ({
  paths,
  permanent,
  empowered,
  onConfirm,
  onCancel,
}) => {
  if (paths.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 pointer-events-auto"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        style={{ backgroundColor: "#18111f" }}
        className="w-[310px] rounded-[12px] border-2 border-[#d4a146] p-4 text-[#f7ead0] shadow-[0_14px_40px_rgba(0,0,0,0.92)]"
      >
        <div
          className={`text-[14px] font-bold mb-2 ${
            empowered || permanent ? "text-[#ff8c5a]" : "text-[#fde047]"
          }`}
        >
          {empowered ? "⚡ 强化宇宙响指 — 化灰目标？" : "✨ 打响指摧毁目标？"}
        </div>

        <div className="max-h-[96px] overflow-y-auto rounded-md border border-[#634b25] bg-[#241a2e] px-2.5 py-2 text-[11px] leading-relaxed mb-2.5">
          {paths.slice(0, 6).map((p, i) => (
            <div key={i} className="truncate">
              • {baseName(p)}
            </div>
          ))}
          {paths.length > 6 && (
            <div className="text-[#c99a44]">…… 等共 {paths.length} 个目标</div>
          )}
        </div>

        {permanent ? (
          <div className="text-[11px] font-semibold text-rose-400 mb-3">
            ⚠️ 当前为「永久粉碎」模式，删除后无法从回收站恢复！
          </div>
        ) : (
          <div className="text-[11px] text-emerald-300 mb-3">
            🛡️ 安全模式：目标将被移至 Windows 回收站，随时可恢复。
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-md border border-[#8a6932] bg-[#2f2438] px-3 py-1.5 text-[12px] font-semibold text-[#e6d5b2] hover:bg-[#433350] cursor-pointer"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="rounded-md border border-[#ff9b6a] bg-[#8f1f30] px-3.5 py-1.5 text-[12px] font-bold text-[#fff4d4] hover:bg-[#b5273d] cursor-pointer"
          >
            打响指化灰
          </button>
        </div>
      </div>
    </div>
  );
};
