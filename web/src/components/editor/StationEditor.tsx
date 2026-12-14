"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import { ClipStage } from "@/components/ClipStage";
import { useSearchShow } from "@/components/SearchShow";
import { StationStage } from "@/components/StationStage";
import { Button } from "@/components/ui/Button";
import { NumberField, SliderField, TextField } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import type {
  Clip,
  Grip,
  Layout,
  LayoutLimits,
  StationInput,
  VideoMeasurement,
  Worker,
} from "@/contracts/types";
import { createStation, samples, searchStation } from "@/lib/api";
import { cn } from "@/lib/cn";
import { number } from "@/lib/format";
import { FIELDS, FIELD_TEXT, stageView, withUnit, type Field } from "@/lib/station";
import { VideoPicker } from "./VideoPicker";

const SLIDER: Record<Field, [min: number, max: number]> = {
  pick_height_cm: [10, 180],
  pick_distance_cm: [20, 80],
  place_height_cm: [10, 180],
  place_distance_cm: [20, 80],
  turn_deg: [0, 120],
};
const START: Layout = {
  pick_height_cm: 40,
  pick_distance_cm: 45,
  place_height_cm: 90,
  place_distance_cm: 45,
  turn_deg: 45,
};
/** Below this, the camera is guessing and the user should measure by hand. */
const UNSURE = 0.65;

const STAGE = "graph-dark h-[380px] lg:h-[calc(100svh-7rem)] lg:max-h-[760px]";

const within = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;

export function StationEditor() {
  const router = useRouter();
  const [way, setWay] = useState<"type" | "cctv">("type");
  const [name, setName] = useState("");
  const [site, setSite] = useState("");
  const [load, setLoad] = useState(12);
  const [rate, setRate] = useState(60);
  const [hours, setHours] = useState(8);
  const [grip, setGrip] = useState<Grip>("fair");
  const [layout, setLayout] = useState<Layout>(START);
  const [limits, setLimits] = useState<LayoutLimits>({});
  const [people, setPeople] = useState<Worker[]>(samples[0].population);
  const [seen, setSeen] = useState<VideoMeasurement | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const [stage, setStage] = useState<"clip" | "sketch">("clip");
  const video = useRef<HTMLVideoElement>(null);
  const [busy, setBusy] = useState(false);
  const [show, watch] = useSearchShow();
  const [problem, setProblem] = useState<string | null>(null);

  const task = useMemo(
    () => ({
      name: name.trim() || "New station",
      load_kg: load,
      lifts_per_hour: rate,
      shift_hours: hours,
      grip,
      layout,
    }),
    [name, load, rate, hours, grip, layout],
  );
  const middle = people[Math.floor(people.length / 2)];
  const stature = within(middle.stature_cm, 120, 220) ? middle.stature_cm : 165;
  const drawn = useDeferredValue(layout);
  const view = useMemo(
    () =>
      stageView(
        { ...task, layout: drawn },
        drawn,
        { label: "Middle", mass_kg: 62, stature_cm: stature },
        "before",
      ),
    // The stage depends on the layout alone, not on the load or the name.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drawn, stature],
  );

  const replay = clip !== null && way === "cctv" && stage === "clip";
  const ok =
    within(load, 0.5, 100) &&
    within(rate, 1, 900) &&
    within(hours, 0.5, 12) &&
    people.every((p) => within(p.stature_cm, 120, 220) && within(p.mass_kg, 30, 200));
  // What the clip says, kept inside the slider.
  const read = (m: VideoMeasurement, f: Field) =>
    Math.min(SLIDER[f][1], Math.max(SLIDER[f][0], Math.round(m[f].value)));
  const unsure = (f: Field) =>
    seen?.source === "video" && seen.lifts_seen > 0 && seen[f].confidence < UNSURE && layout[f] === read(seen, f);

  const measured = (m: VideoMeasurement, moved: Clip | null) => {
    setSeen(m);
    setClip(moved);
    // With no lift in the clip every number is 0. Keep what the user typed.
    if (m.source !== "video" || !m.lifts_seen) return;
    setLayout(Object.fromEntries(FIELDS.map((f) => [f, read(m, f)])) as unknown as Layout);
  };

  const save = async () => {
    setBusy(true);
    setProblem(null);
    const keep = Object.fromEntries(
      FIELDS.filter((f) => limits[f]).map((f) => [f, { min: layout[f], max: layout[f] }]),
    );
    const input: StationInput = {
      name: name.trim(),
      site: site.trim(),
      task,
      population: people as StationInput["population"],
      limits: keep,
      clip: way === "cctv" ? clip : null,
    };
    try {
      let id = "";
      const search = watch(task, input.population, true, async (tell) => {
        ({ id } = await createStation(input));
        return searchStation(id, tell);
      });
      // Once the station is saved, its own page can say that it isn't scored.
      await search.catch((error) => {
        if (!id) throw error;
      });
      router.push(`/stations/${id}`);
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:py-12">
      <form
        className="order-2 space-y-12 lg:order-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok && name.trim() && !busy) void save();
        }}
      >
        <div className="max-lg:hidden">
          <Intro />
        </div>

        <Part title="The job">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" value={name} onChange={setName} placeholder="Bin pick" />
            <TextField label="Where it is" value={site} onChange={setSite} placeholder="Line 2" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField label="Load" unit="kg" min={0.5} max={100} step={0.5} value={load} onChange={setLoad} />
            <NumberField label="Rate" unit="lifts/hour" min={1} max={900} value={rate} onChange={setRate} />
            <NumberField label="Shift" unit="hours" min={0.5} max={12} step={0.5} value={hours} onChange={setHours} />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">How good is the grip?</p>
            <Segmented
              label="How good is the grip?"
              value={grip}
              onChange={setGrip}
              options={[
                { value: "good", label: "Handles" },
                { value: "fair", label: "Okay" },
                { value: "poor", label: "Slippery or bulky" },
              ]}
            />
          </div>
        </Part>

        <Part title="The station">
          <Segmented
            label="How to enter it"
            value={way}
            onChange={setWay}
            options={[
              { value: "type", label: "Use a tape measure" },
              { value: "cctv", label: "Use a CCTV clip" },
            ]}
          />
          {way === "cctv" && <VideoPicker video={video} onMeasured={measured} />}
          <div className="space-y-5">
            {FIELDS.map((field) => (
              <SliderField
                key={field}
                label={FIELD_TEXT[field].label}
                help={FIELD_TEXT[field].help}
                min={SLIDER[field][0]}
                max={SLIDER[field][1]}
                value={layout[field]}
                shown={withUnit(field, layout[field])}
                color="var(--color-before)"
                onChange={(v) => setLayout((old) => ({ ...old, [field]: v }))}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
                  <label className="flex min-h-7 cursor-pointer items-center gap-2 text-text-dim">
                    <input
                      type="checkbox"
                      className="size-4 accent-[var(--color-text)]"
                      checked={!!limits[field]}
                      onChange={(e) =>
                        setLimits((old) => ({
                          ...old,
                          [field]: e.target.checked ? { min: layout[field], max: layout[field] } : undefined,
                        }))
                      }
                    />
                    This can&apos;t change
                  </label>
                  {unsure(field) && (
                    <span className="text-before">The camera isn&apos;t sure. Please measure this one.</span>
                  )}
                </div>
              </SliderField>
            ))}
          </div>
        </Part>

        <Part title="The people">
          <p className="text-[15px] text-text-dim">
            Every layout is scored for all of these and judged by whoever has it worst. Use the
            shortest, middle and tallest people who work here.
          </p>
          <div className="space-y-3">
            {people.map((p, i) => {
              const edit = (patch: Partial<Worker>) =>
                setPeople((old) => old.map((q, n) => (n === i ? { ...q, ...patch } : q)));
              return (
                <fieldset key={p.label} className="grid grid-cols-2 gap-4 sm:grid-cols-[6rem_1fr_1fr] sm:items-center">
                  <legend className="float-left text-[15px] font-medium max-sm:col-span-2 sm:pt-6">
                    {p.label}
                  </legend>
                  <NumberField label="Height" unit="cm" min={120} max={220} value={p.stature_cm} onChange={(v) => edit({ stature_cm: v })} />
                  <NumberField label="Weight" unit="kg" min={30} max={200} value={p.mass_kg} onChange={(v) => edit({ mass_kg: v })} />
                </fieldset>
              );
            })}
          </div>
        </Part>

        <div className="border-t border-rule pt-6">
          <Button type="submit" look="accent" disabled={!ok || !name.trim() || busy}>
            {busy ? "Searching…" : "Save and score"}
          </Button>
          <p role="status" className={cn("mt-3 text-sm", problem ? "text-before" : "text-text-dim")}>
            {problem ??
              (!name.trim()
                ? "Give the station a name first."
                : ok
                  ? `${number(Math.round(rate * hours))} lifts a shift.`
                  : "Some numbers above need fixing first.")}
          </p>
        </div>
        {show}
      </form>

      <div className="order-1 lg:order-2">
        <div className="mb-6 lg:hidden">
          <Intro />
        </div>
        <div className="sticky top-20 overflow-hidden rounded-card">
          {replay ? (
            <ClipStage clip={clip} video={video} className={STAGE} />
          ) : (
            <StationStage view={view} load={0} orbit insetBottom={56} className={STAGE} />
          )}
          {clip && way === "cctv" && (
            <Segmented
              dark
              label="What to show"
              className="absolute top-4 left-4"
              value={stage}
              onChange={setStage}
              options={[
                { value: "clip", label: "Your clip" },
                { value: "sketch", label: "Your numbers" },
              ]}
            />
          )}
          <p className="absolute inset-x-0 bottom-0 px-4 py-3 text-sm text-bone-dim">
            {replay
              ? "Your clip in 3D. The spine lights up as the back bends. Drag to look around."
              : "A sketch of your numbers. The scores come after you save."}
          </p>
        </div>
      </div>
    </div>
  );
}

function Intro() {
  return (
    <>
      <h1 className="text-4xl font-semibold sm:text-5xl">Add a station</h1>
      <p className="mt-3 max-w-prose text-lg text-text-dim">
        Pick one lift that gets repeated all day. You need a tape measure and about two minutes.
      </p>
    </>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="border-b border-rule pb-2 text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
