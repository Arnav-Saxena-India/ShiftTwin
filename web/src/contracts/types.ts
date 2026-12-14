/* Generated from contracts/schema.json by `npm run contracts`. Do not edit. */

/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Language".
 */
export type Language = "en" | "hi";
export type Grip = "good" | "fair" | "poor";
export type Language1 = "en" | "hi";
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Grip".
 */
export type Grip1 = "good" | "fair" | "poor";
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Joint".
 */
export type Joint =
  | "head"
  | "neck"
  | "pelvis"
  | "l5s1"
  | "shoulder_l"
  | "shoulder_r"
  | "elbow_l"
  | "elbow_r"
  | "wrist_l"
  | "wrist_r"
  | "hand_l"
  | "hand_r"
  | "hip_l"
  | "hip_r"
  | "knee_l"
  | "knee_r"
  | "ankle_l"
  | "ankle_r";

export interface ShiftTwin {
  [k: string]: unknown;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Advice".
 */
export interface Advice {
  headline: string;
  /**
   * @minItems 1
   */
  steps: [string, ...string[]];
  why: string;
  caveats: string[];
  language: Language;
  written_by: "sample" | "rules" | "model";
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "AdviceRequest".
 */
export interface AdviceRequest {
  task: LiftTask;
  result: OptimiseResult;
  language?: Language1;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "LiftTask".
 */
export interface LiftTask {
  name: string;
  load_kg: number;
  lifts_per_hour: number;
  shift_hours: number;
  grip?: Grip;
  layout: Layout;
}
/**
 * The five numbers that describe a lifting station. The optimiser may
 * change these and nothing else.
 *
 * turn_deg is how far the trunk twists away from the hips while placing. It is
 * not the angle between the two surfaces: a worker who steps round to face the
 * place point has almost none.
 *
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Layout".
 */
export interface Layout {
  pick_height_cm: number;
  pick_distance_cm: number;
  place_height_cm: number;
  place_distance_cm: number;
  turn_deg: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "OptimiseResult".
 */
export interface OptimiseResult {
  before: Assessment;
  after: Assessment;
  changes: LayoutChange[];
  candidates: Candidate[];
  layouts_tested: number;
  damage_cut_pct: number;
  seconds: number;
  source: "sample" | "engine";
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Assessment".
 */
export interface Assessment {
  layout: Layout;
  niosh: Niosh;
  /**
   * @minItems 1
   */
  workers: [WorkerAssessment, ...WorkerAssessment[]];
  /**
   * Label of the worker with the most damage
   */
  worst_worker: string;
  source: "sample" | "engine";
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Niosh".
 */
export interface Niosh {
  origin: NioshPoint;
  destination: NioshPoint;
  /**
   * Load over the lower of the two weight limits. None when the lift is outside what the equation covers, which is never a pass.
   */
  lifting_index: number | null;
}
/**
 * The revised NIOSH lifting equation at one end of the lift.
 *
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "NioshPoint".
 */
export interface NioshPoint {
  hm: number;
  vm: number;
  dm: number;
  am: number;
  fm: number;
  cm: number;
  rwl_kg: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "WorkerAssessment".
 */
export interface WorkerAssessment {
  worker: Worker;
  reba: Reba;
  shift: ShiftLoad;
  /**
   * @minItems 2
   */
  keyframes: [Keyframe, Keyframe, ...Keyframe[]];
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Worker".
 */
export interface Worker {
  label: string;
  stature_cm: number;
  mass_kg: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Reba".
 */
export interface Reba {
  score: number;
  level: "negligible" | "low" | "medium" | "high" | "very high";
  neck: number;
  trunk: number;
  legs: number;
  upper_arm: number;
  lower_arm: number;
  wrist: number;
}
/**
 * LiFFT over a whole shift.
 *
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "ShiftLoad".
 */
export interface ShiftLoad {
  /**
   * Peak load moment about L5/S1
   */
  moment_nm: number;
  lifts: number;
  /**
   * Cumulative damage, the daily dose
   */
  damage: number;
  /**
   * Probability that the job would be classed as high-risk. It is not the probability that a worker gets hurt.
   */
  risk: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Keyframe".
 */
export interface Keyframe {
  phase: "stand" | "pick" | "lift" | "place";
  /**
   * Position in one lift cycle, 0 to 1
   */
  at: number;
  holding: boolean;
  joints: {
    /**
     * @minItems 3
     * @maxItems 3
     */
    [k: string]: [unknown, unknown, unknown];
  };
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "LayoutChange".
 */
export interface LayoutChange {
  field: "pick_height_cm" | "pick_distance_cm" | "place_height_cm" | "place_distance_cm" | "turn_deg";
  before: number;
  after: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Candidate".
 */
export interface Candidate {
  layout: Layout;
  lifting_index: number | null;
  /**
   * For the worst-off worker
   */
  damage: number;
  /**
   * How much of the station has to move. 0 changes nothing.
   */
  effort: number;
  /**
   * True when no other layout is both safer and less effort
   */
  on_front: boolean;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "AssessRequest".
 */
export interface AssessRequest {
  task: LiftTask;
  /**
   * @minItems 1
   */
  population: [Worker, ...Worker[]];
}
/**
 * What the site allows. A missing field means the engine's default range.
 * To fix a value in place, set min equal to max.
 *
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "LayoutLimits".
 */
export interface LayoutLimits {
  pick_height_cm?: Range | null;
  pick_distance_cm?: Range | null;
  place_height_cm?: Range | null;
  place_distance_cm?: Range | null;
  turn_deg?: Range | null;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Range".
 */
export interface Range {
  min: number;
  max: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "LimitsRequest".
 */
export interface LimitsRequest {
  text: string;
  task: LiftTask;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Measured".
 */
export interface Measured {
  value: number;
  confidence: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "OptimiseRequest".
 */
export interface OptimiseRequest {
  task: LiftTask;
  /**
   * @minItems 1
   */
  population: [Worker, ...Worker[]];
  limits?: LayoutLimits1;
  trials?: number;
  seed?: number;
}
/**
 * What the site allows. A missing field means the engine's default range.
 * To fix a value in place, set min equal to max.
 */
export interface LayoutLimits1 {
  pick_height_cm?: Range | null;
  pick_distance_cm?: Range | null;
  place_height_cm?: Range | null;
  place_distance_cm?: Range | null;
  turn_deg?: Range | null;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "ParsedLimits".
 */
export interface ParsedLimits {
  limits: LayoutLimits;
  understood: Understood[];
  not_understood: string[];
  written_by: "sample" | "rules" | "model";
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Understood".
 */
export interface Understood {
  phrase: string;
  effect: string;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "PoseFrame".
 */
export interface PoseFrame {
  seconds: number;
  joints: {
    /**
     * @minItems 3
     * @maxItems 3
     */
    [k: string]: [unknown, unknown, unknown];
  };
  visibility: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "ReplaySample".
 */
export interface ReplaySample {
  hour: number;
  lifts: number;
  damage: number;
  risk: number;
}
/**
 * What the search says while it runs. The first update has today's layout,
 * the last has the result, and the rest have one round of layouts each.
 *
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "SearchUpdate".
 */
export interface SearchUpdate {
  today?: Assessment | null;
  tested?: number;
  /**
   * How many of those tested are under both limits
   */
  under_limits?: number;
  /**
   * Some of this round's layouts, in the order they were tried
   */
  tried?: TriedLayout[];
  result?: OptimiseResult | null;
  /**
   * Why the search stopped. Nothing comes after this.
   */
  problem?: string | null;
}
/**
 * One layout from the search, with the worker who has it worst.
 *
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "TriedLayout".
 */
export interface TriedLayout {
  layout: Layout;
  /**
   * Label of the worker with the most damage
   */
  worker: string;
  lifting_index: number | null;
  /**
   * For that worker
   */
  damage: number;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "ShiftReplay".
 */
export interface ShiftReplay {
  worker: Worker;
  /**
   * @minItems 2
   */
  samples: [ReplaySample, ReplaySample, ...ReplaySample[]];
  /**
   * Damage at which risk reaches 50%
   */
  limit_damage: number;
  crosses_limit_at_hour: number | null;
  source: "sample" | "engine";
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "Station".
 */
export interface Station {
  name: string;
  site?: string;
  task: LiftTask;
  /**
   * @minItems 1
   */
  population: [Worker, ...Worker[]];
  limits?: LayoutLimits2;
  id: string;
  created_at: string;
  result?: OptimiseResult | null;
}
/**
 * What the site allows. A missing field means the engine's default range.
 * To fix a value in place, set min equal to max.
 */
export interface LayoutLimits2 {
  pick_height_cm?: Range | null;
  pick_distance_cm?: Range | null;
  place_height_cm?: Range | null;
  place_distance_cm?: Range | null;
  turn_deg?: Range | null;
}
/**
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "StationInput".
 */
export interface StationInput {
  name: string;
  site?: string;
  task: LiftTask;
  /**
   * @minItems 1
   */
  population: [Worker, ...Worker[]];
  limits?: LayoutLimits3;
}
/**
 * What the site allows. A missing field means the engine's default range.
 * To fix a value in place, set min equal to max.
 */
export interface LayoutLimits3 {
  pick_height_cm?: Range | null;
  pick_distance_cm?: Range | null;
  place_height_cm?: Range | null;
  place_distance_cm?: Range | null;
  turn_deg?: Range | null;
}
/**
 * What one CCTV clip says about a task. Load, rate and shift length are
 * not here: a camera cannot weigh a box, and a short clip does not show a
 * normal hour. The user types those in.
 *
 * This interface was referenced by `ShiftTwin`'s JSON-Schema
 * via the `definition` "VideoMeasurement".
 */
export interface VideoMeasurement {
  pick_height_cm: Measured;
  pick_distance_cm: Measured;
  place_height_cm: Measured;
  place_distance_cm: Measured;
  turn_deg: Measured;
  lifts_seen: number;
  fps: number;
  frames: PoseFrame[];
  warnings: string[];
  source: "sample" | "video";
}
