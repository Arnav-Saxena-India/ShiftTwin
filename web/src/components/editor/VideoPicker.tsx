"use client";

import { Video } from "lucide-react";
import { useId, useState } from "react";
import { SampleBadge } from "@/components/SampleBadge";
import { NumberField } from "@/components/ui/Fields";
import type { VideoMeasurement } from "@/contracts/types";
import { measureVideo } from "@/lib/api";
import { cn } from "@/lib/cn";

const MAX_MB = 30;

/** Sends one CCTV clip off to be measured. The numbers it finds are a starting
    point that the user checks, never a final answer. */
export function VideoPicker({
  onMeasured,
}: {
  onMeasured: (measurement: VideoMeasurement) => void;
}) {
  const id = useId();
  const [stature, setStature] = useState(165);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [found, setFound] = useState<VideoMeasurement | null>(null);

  const send = async (file: File | undefined) => {
    if (!file || busy) return;
    setFound(null);
    if (!/\.(mp4|avi|mkv|mov|webm)$/i.test(file.name))
      return setProblem("Please choose an MP4, AVI, MKV, MOV or WebM clip.");
    if (file.size > MAX_MB * 1024 * 1024)
      return setProblem(`That clip is over ${MAX_MB} MB. One lift is enough, so try trimming it.`);
    if (!(stature >= 120 && stature <= 220))
      return setProblem("Enter the worker's height first. It sets the scale of the clip.");
    setProblem(null);
    setBusy(file.name);
    try {
      const measurement = await measureVideo(file, stature);
      setFound(measurement);
      onMeasured(measurement);
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="max-w-52">
        <NumberField
          label="Height of the worker in the clip"
          unit="cm"
          min={120}
          max={220}
          value={stature}
          onChange={setStature}
        />
      </div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void send(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-1 rounded-card border border-dashed px-4 py-9 text-center transition-colors",
          "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-before",
          over ? "border-before bg-before/5" : "border-text-dim/50 bg-paper/60 hover:border-text-dim",
        )}
      >
        <input
          id={id}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,.avi,.mkv"
          className="sr-only"
          disabled={!!busy}
          onChange={(e) => {
            void send(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <Video className="mb-1 size-6 text-text-dim" />
        <span className="font-medium">{busy ? "Measuring the lift…" : "Choose a CCTV clip, or drop it here"}</span>
        <span className="text-sm text-text-dim">
          {busy ?? "One worker lifting, with the whole body and the floor in view"}
        </span>
      </label>
      <div role="status" className="text-sm empty:hidden">
        {problem && <p className="text-before">{problem}</p>}
        {found && (
          <div className="space-y-2">
            {found.source === "sample" ? (
              <p className="flex flex-wrap items-center gap-2">
                <SampleBadge /> CCTV measuring isn&apos;t finished yet, so these are example
                numbers and not yours. Please type in your own below.
              </p>
            ) : found.lifts_seen > 0 && (
              <p>
                Found {found.lifts_seen} {found.lifts_seen === 1 ? "lift" : "lifts"}. The numbers below
                are filled in. Please check them.
              </p>
            )}
            {found.source === "video" &&
              found.warnings.map((warning) => (
                <p key={warning} className="text-text-dim">
                  {warning}
                </p>
              ))}
          </div>
        )}
      </div>
      <p className="text-sm text-text-dim">
        Make sure the worker knows and agrees. The clip is measured and then deleted.
      </p>
    </div>
  );
}
