import React from "react";
import type { BubbleState } from "../hooks/usePetStateMachine";

interface SpeechBubbleProps {
  bubble: BubbleState | null;
  align?: "left" | "right" | "center";
  className?: string;
}

const VARIANT_CLASSES: Record<BubbleState["variant"], string> = {
  default: "bg-white/95 text-slate-800 border-slate-300",
  thanos: "bg-[#2a123d] text-amber-200 border-amber-400",
  rocket: "bg-amber-50 text-stone-900 border-amber-500",
  angry: "bg-[#4a0e1f] text-rose-100 border-rose-400",
  meme: "bg-white text-slate-900 border-sky-500",
};

const TAIL_CLASSES: Record<BubbleState["variant"], string> = {
  default: "border-t-white/95",
  thanos: "border-t-[#2a123d]",
  rocket: "border-t-amber-50",
  angry: "border-t-[#4a0e1f]",
  meme: "border-t-white",
};

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({
  bubble,
  align = "center",
  className = "",
}) => {
  if (!bubble) return null;

  const tailPosition =
    align === "left"
      ? "left-7"
      : align === "right"
        ? "right-7"
        : "left-1/2 -translate-x-1/2";

  return (
    <div
      key={bubble.id}
      className={`pointer-events-none select-none z-30 animate-bubble-pop ${className}`}
    >
      <div
        className={`relative rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-bold leading-tight shadow-[0_6px_18px_rgba(0,0,0,0.35)] whitespace-nowrap max-w-[180px] text-center ${VARIANT_CLASSES[bubble.variant]}`}
        style={{ whiteSpace: "normal", wordBreak: "break-word" }}
      >
        {bubble.text}
        <span
          className={`absolute -bottom-[8px] ${tailPosition} h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent ${TAIL_CLASSES[bubble.variant]}`}
        />
      </div>
    </div>
  );
};
