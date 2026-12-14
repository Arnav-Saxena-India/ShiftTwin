"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Clip } from "@/contracts/types";
import { cn } from "@/lib/cn";
import type { ClipScene } from "@/lib/clipScene";

/** Everyone from a clip in 3D, moving as they did. With `video`, the two keep
    the same time, so they can be watched side by side. */
export function ClipStage({
  clip,
  video,
  className,
}: {
  clip: Clip;
  video?: RefObject<HTMLVideoElement | null>;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<Record<string, HTMLDivElement | null>>({});
  const scene = useRef<ClipScene | null>(null);
  const latest = useRef(clip);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");

  useEffect(() => {
    latest.current = clip;
    scene.current?.setClip(clip);
  }, [clip]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let live = true;
    const cleanups: (() => void)[] = [];
    import("@/lib/clipScene")
      .then(({ ClipScene }) => {
        if (!live) return;
        const stage = new ClipScene(element, {
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          time: () => {
            const playing = video?.current;
            return playing && playing.readyState >= 2 ? playing.currentTime : null;
          },
          onLabels: (labels) => {
            for (const { label, x, y } of labels) {
              const tag = tags.current[label];
              if (tag) tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
            }
          },
        });
        scene.current = stage;
        stage.setClip(latest.current);
        const resize = new ResizeObserver(() => stage.resize());
        resize.observe(element);
        const seen = new IntersectionObserver(([entry]) => stage.setVisible(entry.isIntersecting));
        seen.observe(element);
        cleanups.push(() => resize.disconnect(), () => seen.disconnect(), () => stage.dispose());
        setState("ready");
      })
      .catch(() => live && setState("flat"));
    return () => {
      live = false;
      cleanups.forEach((clean) => clean());
      scene.current = null;
    };
  }, [video]);

  const { people } = clip;
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {state === "flat" ? (
        <p className="grid h-full place-items-center px-6 text-center text-sm text-bone-dim">
          This browser can&apos;t draw in 3D, so the replay isn&apos;t shown.
        </p>
      ) : (
        <canvas
          ref={canvas}
          role="img"
          aria-label={`${people.length === 1 ? "One person" : `${people.length} people`} from the clip, moving as they did in it`}
          className={cn(
            "absolute inset-0 size-full cursor-grab transition-opacity duration-700 active:cursor-grabbing",
            state === "ready" ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      {state === "ready" && (
        <div aria-hidden className="pointer-events-none absolute inset-0 text-xs">
          {people.map(({ label }) => (
            <div
              key={label}
              ref={(tag) => {
                tags.current[label] = tag;
              }}
              className={cn(
                "absolute top-0 left-0 rounded-md border px-2 py-1 whitespace-nowrap will-change-transform",
                label === clip.lift_by
                  ? "border-bone bg-bone font-medium text-ink-950"
                  : "border-ink-600 bg-ink-950/85 text-bone-dim",
              )}
            >
              {label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
