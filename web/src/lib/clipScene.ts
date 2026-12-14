/**
 * Replays a clip in 3D: everyone in it, where they stood, moving as they moved.
 * The camera stands where the CCTV camera did, so the two can be compared.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Clip, Movement } from "@/contracts/types";
import { Figure, type Bones } from "./figure";
import { JOINTS } from "./clip";
import { makeBones, measure, settle, type Lengths } from "./motion";
import { block, BOX, carton, room, steel, studio, wood } from "./scene";

const UP = new THREE.Vector3(0, 1, 0);
const HATS = ["#e8693a", "#e0a33a", "#d9d2c2"];
const TOUCH = 0.2; // seconds for a box to settle into the hands, or onto a surface
const BENT = THREE.MathUtils.degToRad(75); // the spine is fully lit at this much bend

const smooth = (v: number) => THREE.MathUtils.smoothstep(v, 0, 1);

interface Spot {
  at: THREE.Vector3;
  yaw: number;
}

interface Load {
  mesh: THREE.Group;
  pick: number;
  place: number;
  from: Spot;
  to: Spot;
  /** When it turns up, because the one before it has gone. */
  shows: number;
  /** When it moves along to make room, and by how much. */
  moves: { at: number; by: THREE.Vector3 }[];
}

interface Person {
  label: string;
  seconds: number[];
  bones: Bones[];
  lengths: Lengths;
  figure: Figure;
  now: Bones;
  loads: Load[];
  stature: number;
}

const middleOf = (b: Bones, out = new THREE.Vector3()) =>
  out.addVectors(b.hand_l, b.hand_r).multiplyScalar(0.5);
const feetOf = (b: Bones, out = new THREE.Vector3()) =>
  out.addVectors(b.ankle_l, b.ankle_r).multiplyScalar(0.5).setY(0);

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Arms and legs don't change length, however the camera saw them. */
function trueLengths(bones: Bones[]): Lengths {
  const all = bones.map(measure);
  const of = (key: keyof Lengths) => median(all.map((l) => l[key]));
  return {
    thigh: of("thigh"), shank: of("shank"), upper: of("upper"),
    lower: of("lower"), forearmShare: of("forearmShare"), trunk: of("trunk"),
  };
}

/** Where someone is at this second, with a smooth path between the moments we kept. */
function poseAt({ seconds, bones, lengths, now }: Person, at: number): Bones {
  const next = seconds.findIndex((s) => s > at);
  const i = next < 0 ? seconds.length - 2 : Math.max(0, next - 1);
  const u = THREE.MathUtils.clamp((at - seconds[i]) / (seconds[i + 1] - seconds[i]), 0, 1);
  const [p, a, b, n] = [bones[i - 1] ?? bones[i], bones[i], bones[i + 1], bones[i + 2] ?? bones[i + 1]];
  const curve = (w: number, x: number, y: number, z: number) =>
    x + 0.5 * u * (y - w + u * (2 * w - 5 * x + 4 * y - z + u * (3 * (x - y) + z - w)));
  for (const j of JOINTS)
    now[j].set(
      curve(p[j].x, a[j].x, b[j].x, n[j].x),
      curve(p[j].y, a[j].y, b[j].y, n[j].y),
      curve(p[j].z, a[j].z, b[j].z, n[j].z),
    );
  return settle(now, (key) => lengths[key]);
}

const facing = (b: Bones) => {
  const across = new THREE.Vector3().subVectors(b.hand_r, b.hand_l);
  return Math.atan2(across.x, across.z);
};

export interface HeadLabel {
  label: string;
  x: number;
  y: number;
}

export class ClipScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
  private controls: OrbitControls;
  private stage = new THREE.Group();
  private people: Person[] = [];
  private length = 1;
  private clock = 0;
  private last = 0;
  private request = 0;
  private visible = true;
  private target = new THREE.Vector3(0, 0.85, 0);
  private width = 2;

  constructor(
    private canvas: HTMLCanvasElement,
    private options: {
      still?: boolean;
      /** The clip's own time, or null to keep time here. */
      time: () => number | null;
      onLabels: (labels: HeadLabel[]) => void;
    },
  ) {
    this.renderer = studio(canvas);
    this.scene.add(...room(1, 1.5), this.stage);
    this.camera.position.set(0, 2.7, 5);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, {
      enableZoom: false,
      enablePan: false,
      enableDamping: true,
      minPolarAngle: THREE.MathUtils.degToRad(38),
      maxPolarAngle: THREE.MathUtils.degToRad(86),
    });
    canvas.style.touchAction = "pan-y"; // a vertical swipe still scrolls the page
    this.request = requestAnimationFrame(this.tick);
  }

  setClip(clip: Clip) {
    this.empty();
    this.people = clip.people.filter((p) => p.seconds.length > 1).map((p, i) => this.person(p, clip, i));
    this.length = Math.max(1, ...this.people.map((p) => p.seconds[p.seconds.length - 1]));
    const feet = this.people.flatMap((p) => p.bones.map((b) => feetOf(b)));
    const [low, high] = [Math.min(...feet.map((f) => f.x)), Math.max(...feet.map((f) => f.x))];
    this.target.set((low + high) / 2, 0.82, median(feet.map((f) => f.z)));
    this.width = high - low + 2.1;
    this.resize();
  }

  private person(movement: Movement, clip: Clip, index: number): Person {
    const bones = movement.points.map((row) => {
      const b = makeBones();
      JOINTS.forEach((j, i) =>
        b[j].set(row[i * 3] / 100, row[i * 3 + 1] / 100, row[i * 3 + 2] / 100),
      );
      return b;
    });
    const lead = movement.label === clip.lift_by;
    const others = clip.people.filter((p) => p.label !== clip.lift_by).map((p) => p.label);
    const figure = new Figure(HATS[lead ? 0 : 1 + (others.indexOf(movement.label) % 2)] ?? HATS[index]);
    this.stage.add(figure.group);
    const person: Person = {
      label: movement.label,
      seconds: movement.seconds,
      bones,
      lengths: trueLengths(bones),
      figure,
      now: makeBones(),
      loads: [],
      stature: movement.stature_cm / 100,
    };
    this.furnish(person, movement);
    return person;
  }

  /** Puts a box and something to stand it on wherever the hands stopped. */
  private furnish(person: Person, { carries }: Movement) {
    if (!carries.length) return;
    const apart = median(
      carries.flatMap(({ pick, place }) =>
        [0.3, 0.5, 0.7].map((u) => {
          const b = poseAt(person, pick + (place - pick) * u);
          return b.hand_l.distanceTo(b.hand_r);
        }),
      ),
    );
    const size = THREE.MathUtils.clamp(apart / BOX.width, 1, 1.5);
    const tall = (BOX.height * size) / 2;

    const spot = (at: number): Spot => {
      const b = poseAt(person, at);
      const hands = middleOf(b);
      hands.y = Math.max(tall, hands.y);
      return { at: hands, yaw: facing(b) };
    };
    const picks = carries.map((c) => spot(c.pick));
    const places = carries.map((c) => spot(c.place));
    const feet = feetOf(poseAt(person, carries[0].pick));

    for (const group of [picks, places]) {
      // Boards above one another share posts, like a rack.
      const racks: Spot[][] = [];
      for (const s of group) {
        const rack = racks.find((r) => Math.hypot(r[0].at.x - s.at.x, r[0].at.z - s.at.z) < 0.5);
        if (rack) rack.push(s);
        else racks.push([s]);
      }
      for (const rack of racks) {
        const x = rack.reduce((sum, s) => sum + s.at.x, 0) / rack.length;
        const z = rack.reduce((sum, s) => sum + s.at.z, 0) / rack.length;
        const boards: Spot[][] = [];
        for (const s of rack) {
          s.at.setX(x).setZ(z);
          s.yaw = rack[0].yaw;
          const board = boards.find((b) => Math.abs(b[0].at.y - s.at.y) < 0.2);
          if (board) board.push(s);
          else boards.push([s]);
        }
        const heights = boards.map((board) => {
          const y = board.reduce((sum, s) => sum + s.at.y, 0) / board.length;
          for (const s of board) s.at.y = y;
          return y - tall;
        });
        this.stand(new THREE.Vector3(x, 0, z), feet, heights, size);
      }
    }

    const same = (a: Spot, b: Spot) => a.at.distanceTo(b.at) < 0.01;
    person.loads = carries.map((carry, i) => {
      const mesh = carton();
      mesh.scale.setScalar(size);
      this.stage.add(mesh);
      const before = carries.findLastIndex((_, n) => n < i && same(picks[n], picks[i]));
      // Boxes left on one surface move along, away from the hands that bring the next.
      const along = new THREE.Vector3(Math.sin(places[i].yaw), 0, Math.cos(places[i].yaw));
      if (along.dot(new THREE.Vector3(0, 0, -1)) < 0) along.negate();
      return {
        mesh,
        ...carry,
        from: picks[i],
        to: places[i],
        shows: before < 0 ? -1 : carries[before].pick + 0.5,
        moves: carries
          .filter((_, n) => n > i && same(places[n], places[i]))
          .map((c) => ({ at: c.place - 1, by: along.clone().multiplyScalar(BOX.width * size + 0.04) })),
      };
    });
  }

  /** Boards at these heights on shared posts. Nothing is drawn for the floor. */
  private stand(at: THREE.Vector3, feet: THREE.Vector3, heights: number[], size: number) {
    const raised = heights.filter((h) => h > 0.06);
    if (!raised.length) return;
    const away = new THREE.Vector3().subVectors(at, feet).setY(0).normalize();
    const group = new THREE.Group();
    group.position.copy(at).addScaledVector(away, 0.08);
    group.rotation.y = Math.atan2(-away.z, away.x);
    const [deep, wide] = [BOX.depth * size + 0.16, BOX.width * size + 0.5];
    for (const h of raised) {
      const board = block(deep, 0.03, wide, wood);
      board.position.y = h - 0.015;
      group.add(board);
    }
    const top = Math.max(...raised);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const post = block(0.03, top, 0.03, steel);
        post.position.set((x * (deep - 0.04)) / 2, top / 2 - 0.02, (z * (wide - 0.04)) / 2);
        group.add(post);
      }
    this.stage.add(group);
  }

  setVisible(visible: boolean) {
    if (visible && !this.visible) {
      this.last = 0;
      this.request = requestAnimationFrame(this.tick);
    }
    this.visible = visible;
  }

  resize() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const away = Math.max(2.35 / (2 * half), this.width / (2 * half * this.camera.aspect)) + 0.5;
    const offset = this.camera.position.clone().sub(this.controls.target);
    this.camera.position.copy(this.target).add(offset.setLength(away));
    this.controls.target.copy(this.target);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.target);
  }

  private empty() {
    this.stage.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    this.stage.clear();
  }

  dispose() {
    this.visible = false;
    cancelAnimationFrame(this.request);
    this.controls.dispose();
    this.empty();
    this.renderer.dispose();
  }

  private tick = (ms: number) => {
    if (!this.visible) return;
    this.request = requestAnimationFrame(this.tick);
    const dt = this.last ? Math.min(0.1, (ms - this.last) / 1000) : 0;
    this.last = ms;
    const given = this.options.time();
    if (given !== null) this.clock = given;
    else if (this.options.still) this.clock = this.people[0]?.loads[0]?.pick ?? 0;
    else this.clock = (this.clock + dt) % (this.length + 0.4);
    this.controls.update();
    this.draw(Math.min(this.clock, this.length), ms / 1000);
    this.renderer.render(this.scene, this.camera);
  };

  private draw(at: number, seconds: number) {
    const spine = new THREE.Vector3();
    const labels = this.people.map((person) => {
      const b = poseAt(person, at);
      spine.subVectors(b.neck, b.pelvis);
      person.figure.setHeat(spine.angleTo(UP) / BENT);
      const hips = new THREE.Vector3().subVectors(b.hip_r, b.hip_l);
      person.figure.update(b, person.stature, seconds, Math.atan2(hips.x, hips.z));
      for (const load of person.loads) this.drawLoad(load, b, at);
      const head = b.head.clone().setY(b.head.y + 0.3).project(this.camera);
      return {
        label: person.label,
        x: ((head.x + 1) / 2) * this.canvas.clientWidth,
        y: ((1 - head.y) / 2) * this.canvas.clientHeight,
      };
    });
    this.options.onLabels(labels);
  }

  private drawLoad({ mesh, pick, place, from, to, shows, moves }: Load, b: Bones, at: number) {
    const full = mesh.userData.size ?? (mesh.userData.size = mesh.scale.x);
    const grown = smooth((at - shows) / 0.35);
    mesh.visible = grown > 0.01;
    mesh.scale.setScalar(Math.max(0.01, full * grown));
    const turned = facing(b);
    // Take the shorter way round, because a box looks the same from both ends.
    const turn = (a: number, c: number, u: number) => {
      const gap = ((((c - a) % Math.PI) + Math.PI * 1.5) % Math.PI) - Math.PI / 2;
      return a + gap * u;
    };
    const hands = middleOf(b);
    hands.y = Math.max((BOX.height * full) / 2, hands.y);
    if (at < place) {
      const held = smooth((at - pick) / TOUCH);
      mesh.position.copy(from.at).lerp(hands, held);
      mesh.rotation.y = turn(from.yaw, turned, held);
      const left = smooth((at - place + TOUCH) / TOUCH);
      mesh.position.lerp(to.at, left);
      mesh.rotation.y = turn(mesh.rotation.y, to.yaw, left);
    } else {
      mesh.position.copy(to.at);
      mesh.rotation.y = to.yaw;
      for (const move of moves) mesh.position.addScaledVector(move.by, smooth((at - move.at) / 0.6));
    }
  }
}
