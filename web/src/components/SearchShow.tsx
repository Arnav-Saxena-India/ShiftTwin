"use client";

import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Button } from "@/components/ui/Button";
import type { LiftTask, OptimiseResult, SearchUpdate, Worker } from "@/contracts/types";
import { cn } from "@/lib/cn";
import { clock, index, number, percent } from "@/lib/format";
import { SearchReel, type Act, type Reading } from "@/lib/searchReel";
import { changeText, loadShare, stillHigh, totalLifts, withUnit, worst } from "@/lib/station";

interface Job {
  task: LiftTask;
  population: Worker[];
  updates: SearchUpdate[];
  /** Called when the viewer has seen enough. The search itself carries on. */
  close: () => void;
}

type Search = (tell: (update: SearchUpdate) => void) => Promise<OptimiseResult>;

/**
 * Fills the screen with the search while it runs.
 *
 *     const [show, watch] = useSearchShow();
 *     const result = await watch(task, population, false, (tell) => searchStation(id, tell));
 *
 * It resolves once there is a result and the viewer has moved on, and fails when
 * the search does. `stay` keeps the last screen up while another page loads.
 */
export function useSearchShow() {
  const [job, setJob] = useState<Job | null>(null);
  const watch = useCallback(
    async (task: LiftTask, population: Worker[], stay: boolean, search: Search) => {
      const updates: SearchUpdate[] = [];
      const closed = new Promise<void>((close) => setJob({ task, population, updates, close }));
      try {
        const result = await search((update) => updates.push(update));
        await closed;
        if (!stay) setJob(null);
        return result;
      } catch (error) {
        setJob(null);
        throw error;
      }
    },
    [],
  );
  return [job && <SearchShow {...job} />, watch] as const;
}

const SLOW = 12; // seconds before we say why nothing is moving yet

function SearchShow({ task, population, updates, close }: Job) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const reel = useRef<SearchReel>(null);
  const time = useRef<HTMLElement>(null);
  const lifts = useRef<HTMLElement>(null);
  const load = useRef<HTMLElement>(null);
  const tested = useRef<HTMLElement>(null);
  const safe = useRef<HTMLElement>(null);
  const trying = useRef<HTMLParagraphElement>(null);

  const [act, setAct] = useState<Act>("today");
  const [slow, setSlow] = useState(false);
  const [left, setLeft] = useState(false);
  const result = act === "best" ? updates.at(-1)?.result : null;

  useEffect(() => {
    const box = dialog.current!;
    box.showModal();
    document.documentElement.style.overflow = "hidden";
    const timer = setTimeout(() => setSlow(true), SLOW * 1000);
    let spoken = 0;
    const onFrame = (now: Reading) => {
      const put = (at: { current: HTMLElement | null }, text: string) => {
        if (at.current && at.current.textContent !== text) at.current.textContent = text;
      };
      put(time, clock(now.shift * task.shift_hours));
      put(lifts, number(Math.round(now.shift * totalLifts(task))));
      put(load, now.load === null ? "…" : percent(now.load * now.shift));
      put(tested, number(now.tested));
      put(safe, number(now.safe));
      // Slower than the figures, so that it can be read
      if (now.layout && performance.now() - spoken > 260) {
        spoken = performance.now();
        const { pick_height_cm, pick_distance_cm, place_height_cm, turn_deg } = now.layout;
        put(
          trying,
          `Pick at ${Math.round(pick_height_cm)} cm, reach ${Math.round(pick_distance_cm)} cm, ` +
            `place at ${Math.round(place_height_cm)} cm, twist ${Math.round(turn_deg)}°`,
        );
      }
    };
    reel.current = new SearchReel({
      canvas: canvas.current!,
      stage: stage.current!,
      plot: plot.current!,
      task,
      population,
      updates,
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onAct: setAct,
      onFrame,
    });
    return () => {
      clearTimeout(timer);
      reel.current?.dispose();
      document.documentElement.style.overflow = "";
      box.close();
    };
  }, [task, population, updates]);

  const leave = () => {
    if (act !== "best") reel.current?.dispose();
    setLeft(true);
    close();
  };
  // Skipping goes to the answer, or out of the way if there isn't one yet.
  const skip = () => {
    if (act !== "best" && reel.current?.finish()) return;
    leave();
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Searching for a better layout"
      onCancel={(e) => {
        e.preventDefault();
        skip();
      }}
      className={cn(
        "graph-dark fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden text-bone",
        left && act !== "best" && "hidden",
      )}
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />

      <div className={cn("relative flex h-full flex-col", act === "best" && "invisible")}>
        <header className="flex items-start justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6">
          <div>
            <h2 className="text-xl font-semibold sm:text-3xl">
              {act === "today" ? "One whole shift, the way it is today" : "Every figure is a different layout"}
            </h2>
            <p className="mt-1 text-sm text-bone-dim sm:text-base">
              {act === "today"
                ? `${task.load_kg} kg, lifted ${number(totalLifts(task))} times.`
                : "Its number is how much of the safe limit it uses up. Green is under 100%."}
            </p>
          </div>
          <Button look="ghost" size="sm" onClick={skip}>
            Skip
          </Button>
        </header>

        <div ref={stage} className="min-h-0 flex-1 max-sm:mx-2 sm:mx-6 sm:my-2" />

        <div className="border-t border-ink-700 bg-ink-950/70 px-4 py-4 sm:px-8 sm:py-5">
          <div className="flex min-h-[10.5rem] flex-col justify-center sm:min-h-[7.5rem]">
            {act === "today" && (
              <>
                <dl className="flex flex-wrap gap-x-10 gap-y-3 sm:gap-x-16">
                  <Stat label="Time" value={time} />
                  <Stat label="Lifts done" value={lifts} />
                  <Stat label="Of the shift limit" value={load} />
                </dl>
                {slow && (
                  <p role="status" className="mt-3 text-sm text-bone-dim">
                    Still getting started. The first search can take a minute if the server was asleep.
                  </p>
                )}
              </>
            )}
            <div
              className={cn(
                "grid gap-x-12 gap-y-3 sm:grid-cols-[minmax(22rem,auto)_1fr]",
                act === "today" && "hidden",
              )}
            >
              <div>
                <dl className="flex gap-x-10 sm:gap-x-14">
                  <Stat label="Layouts tested" value={tested} />
                  <Stat label="Under both limits" value={safe} lit />
                </dl>
                <p ref={trying} aria-hidden className="mt-3 text-[13px] text-bone-dim tabular-nums sm:text-sm" />
              </div>
              <div className="flex min-w-0 gap-3">
                <div ref={plot} aria-hidden className="h-14 min-w-0 flex-1 sm:h-[6.5rem]" />
                <p className="w-20 self-center text-xs text-bone-dim max-sm:hidden">
                  Each dot is a layout. Below the line is safe.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {result && (
        <div className="absolute inset-0 grid overflow-y-auto max-lg:pt-[41dvh] lg:grid-cols-[58fr_42fr] lg:items-center">
          <Answer result={result} task={task} leaving={left} onLeave={leave} />
        </div>
      )}
    </dialog>
  );
}

function Stat({
  label,
  value,
  lit,
}: {
  label: string;
  value: Ref<HTMLElement>;
  lit?: boolean;
}) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1.5 text-xs text-bone-dim sm:text-sm">{label}</dt>
      <dd
        ref={value}
        className={cn(
          "min-w-[3ch] font-display text-4xl leading-none font-semibold tabular-nums sm:text-6xl",
          lit && "text-after-lit",
        )}
      />
    </div>
  );
}

function Answer({
  result,
  task,
  leaving,
  onLeave,
}: {
  result: OptimiseResult;
  task: LiftTask;
  leaving: boolean;
  onLeave: () => void;
}) {
  const { before, after, changes, layouts_tested } = result;
  const high = stillHigh(after);
  const share = (a: typeof before) => percent(loadShare(worst(a).shift.damage));
  let reason = "The least you can change that puts every worker under both limits.";
  if (high.length) reason = `The closest we could get. It is still too high: ${high.join(", and ")}.`;
  if (!changes.length)
    reason = high.length
      ? `Nothing inside your limits does better. It is still too high: ${high.join(", and ")}.`
      : "It is already under both limits, and nothing easier was found.";

  return (
    <div className="px-4 pb-8 transition delay-300 duration-500 sm:px-8 starting:translate-y-3 starting:opacity-0 lg:col-start-2 lg:pr-14">
      <h2 className="text-3xl font-semibold sm:text-5xl">
        {changes.length
          ? `Best of ${number(layouts_tested)} layouts`
          : `Today's layout beat ${number(layouts_tested)} others`}
      </h2>
      <p className="mt-3 max-w-prose text-bone-dim sm:text-lg">{reason}</p>

      <dl className="mt-6 grid grid-cols-2 gap-4">
        <Change label="Back load, worst-off worker" before={share(before)} after={share(after)} />
        <Change
          label="Lifting index"
          before={index(before.niosh.lifting_index)}
          after={index(after.niosh.lifting_index)}
        />
      </dl>

      {changes.length > 0 && (
        <ul className="mt-6 divide-y divide-ink-700 border-y border-ink-700">
          {changes.map((change) => (
            <li key={change.field} className="flex items-baseline justify-between gap-4 py-2.5">
              <span className="text-[15px]">{changeText(change.field, change.before, change.after)}</span>
              <span className="font-display text-lg whitespace-nowrap tabular-nums">
                <span className="text-bone-dim">{withUnit(change.field, change.before)} → </span>
                {withUnit(change.field, change.after)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Button autoFocus look="accent" className="mt-7" disabled={leaving} onClick={onLeave}>
        {leaving ? "Opening…" : "See it on the station"} <ArrowRight className="size-4" />
      </Button>
      <p className="mt-4 text-xs text-bone-dim">
        {number(layouts_tested * before.workers.length)} shifts of {number(totalLifts(task))} lifts worked
        out in {result.seconds.toFixed(1)} s.
      </p>
    </div>
  );
}

function Change({ label, before, after }: { label: ReactNode; before: string; after: string }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="mt-1.5 text-xs text-bone-dim sm:text-sm">{label}</dt>
      <dd className="font-display text-2xl leading-none font-semibold whitespace-nowrap tabular-nums sm:text-3xl xl:text-4xl">
        <span className="text-before-lit">{before}</span>
        <span className="text-bone-dim"> → </span>
        <span className="text-after-lit">{after}</span>
      </dd>
    </div>
  );
}
