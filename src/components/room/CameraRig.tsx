"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HOME, alongside, outwards, placePose, placeTowards, turn, type Pose } from "@/config/places";
import { ENTRANCE_START } from "@/config/room";
import { Spring, planPath } from "@/lib/cameraPath";
import { getAim, setAim } from "@/lib/roomAim";
import { getFocus, goTo, leaveStop, setFocus } from "@/lib/roomFocus";
import StopTargets from "./StopTargets";

/** Feel of the camera. Paces: higher = quicker, lower = softer. */
const MOTION = {
  /** how quickly the camera follows where it is headed */
  follow: 9,
  /** pace of a glide between places; long ways and big turns are slowed towards `slowest` */
  glide: 4.4,
  slowest: 3,
  perMeter: 0.25,
  perRadian: 0.25,
  /** pace and delay (s) of the opening move from the door */
  entrance: 2.6,
  entranceDelay: 0.3,
  /** share of a glide after which the visitor counts as arrived */
  arrival: 0.97,
};

/** The view leans towards the mouse (radians at the window edge). */
const LOOK = { pace: 3.2, home: { yaw: 0.11, pitch: 0.085 }, place: { yaw: 0.045, pitch: 0.035 } };

/** Dragging pulls the room along up to a limit; letting go glides to the place in that direction. */
const DRAG = {
  /** px before a press becomes a drag, and before it picks a place */
  start: 5,
  pick: 36,
  /** radians per window width, and the most the view gives way */
  turn: 0.95,
  max: 0.42,
  maxPitch: 0.24,
  /** how much farther than the view a drag reaches when it picks a place */
  reach: 1.6,
  /** pace of springing back when there is nothing in that direction */
  back: 5,
};

/**
 * Zooming (wheel, trackpad or two fingers): in goes to the place under the mouse, out goes one step back.
 * The first small movement is enough, and one swipe is one step.
 */
const ZOOM = {
  /** px of scrolling, or change in finger distance, that starts a step */
  scroll: 12,
  pinch: 0.12,
  /** ms before the next step, and the silence that ends a trackpad swipe with its run-out */
  pause: 650,
  quiet: 160,
  /** px: a single event this large is the notch of a mouse wheel */
  notch: 60,
};

/** Page content under the pointer that scrolls by itself, such as a window on the laptop. */
function scrollsItself(target: EventTarget | null) {
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    if (el.matches("dialog, [aria-modal=true]")) return true;
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

type Glide = {
  curve: THREE.CatmullRomCurve3;
  progress: Spring;
  pace: number;
  delay: number;
  from: Pose;
  to: Pose;
};

const soft = (v: number, max: number) => max * Math.tanh(v / max);

/**
 * Camera that moves from place to place (config/places.ts), never freely:
 *  - comes in from the doorway (skipped with prefers-reduced-motion)
 *  - leans gently towards the mouse
 *  - a drag pulls the room along and names the place it leads to; letting go glides there
 *  - click an object, zoom in over it, or press an arrow key to go to a place
 *  - zoom out, Escape or a click on nothing steps back: object, desk, whole room
 *  - "room:goto" and "room:leave" (lib/roomFocus.ts) do the same from the rest of the page
 * A glide goes around the furniture; position and gaze share one progress value, so the
 * camera turns while moving and arrives already facing the view.
 */
export default function CameraRig({ onReady }: { onReady?: () => void }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const baseFov = useRef(camera.fov);
  /** where the camera is headed, without the lean and the drag */
  const goal = useRef<Pose>({ position: new THREE.Vector3(...ENTRANCE_START.position), yaw: ENTRANCE_START.yaw, pitch: ENTRANCE_START.pitch, fov: camera.fov });
  const [ex, ey, ez] = ENTRANCE_START.position;
  const cam = useRef({ x: new Spring(ex), y: new Spring(ey), z: new Spring(ez), yaw: new Spring(ENTRANCE_START.yaw), pitch: new Spring(ENTRANCE_START.pitch), fov: new Spring(camera.fov) });
  const glide = useRef<Glide | null>(null);
  /** mouse position, -1..1 from the middle, and the lean it causes */
  const mouse = useRef({ x: 0, y: 0 });
  const lean = useRef({ yaw: new Spring(0), pitch: new Spring(0) });
  const pull = useRef({ held: false, yaw: new Spring(0), pitch: new Spring(0) });

  useEffect(() => {
    const el = gl.domElement;
    const g = goal.current;
    const c = cam.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lens = () => ({ fov: baseFov.current, width: el.clientWidth, height: el.clientHeight });

    const go = (id: string, opening = false) => {
      const to = placePose(id, lens());
      if (!to) return;
      const p = pull.current;
      p.held = false;
      p.yaw.jump(0);
      p.pitch.jump(0);
      setAim({ dragging: false, target: null, hovered: null });
      setFocus(id, reduce.matches);
      const l = lean.current;
      const yaw = c.yaw.value - l.yaw.value;
      to.yaw = yaw + turn(yaw, to.yaw);
      if (reduce.matches) {
        glide.current = null;
        Object.assign(g, to);
        c.x.jump(to.position.x);
        c.y.jump(to.position.y);
        c.z.jump(to.position.z);
        c.yaw.jump(to.yaw);
        c.pitch.jump(to.pitch);
        c.fov.jump(to.fov);
        return;
      }
      const from: Pose = { position: new THREE.Vector3(c.x.value, c.y.value, c.z.value), yaw, pitch: c.pitch.value - l.pitch.value, fov: c.fov.value };
      const curve = planPath(from.position, to.position);
      const length = curve.getLength();
      const progress = new Spring(0);
      // already moving: keep the pace instead of stopping and starting again
      if (length > 0.05) {
        const dir = curve.getTangentAt(0);
        progress.velocity = THREE.MathUtils.clamp((c.x.velocity * dir.x + c.z.velocity * dir.z) / length, 0, 2);
      }
      glide.current = {
        curve,
        progress,
        pace: opening ? MOTION.entrance : Math.max(MOTION.slowest, MOTION.glide - MOTION.perMeter * length - MOTION.perRadian * Math.abs(to.yaw - yaw)),
        delay: opening ? MOTION.entranceDelay : 0,
        from,
        to,
      };
    };

    /** The pose of the current place, also while the camera is still on its way there. */
    const settled = () => glide.current?.to ?? g;
    const towards = (right: number, up: number, reach: number) => placeTowards(settled(), getFocus().place, right, up, reach);
    const back = () => {
      const to = outwards(getFocus().place);
      if (to) go(to);
    };

    go(HOME, true);
    onReady?.();

    const onGoto = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id !== getFocus().place) go(id);
    };
    window.addEventListener("room:goto", onGoto);
    window.addEventListener("room:leave", back);

    let press: { id: number; x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      if (press || (e.pointerType === "mouse" && e.button !== 0)) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !reduce.matches) {
        const box = el.getBoundingClientRect();
        mouse.current.x = ((e.clientX - box.left) / box.width) * 2 - 1;
        mouse.current.y = ((e.clientY - box.top) / box.height) * 2 - 1;
      }
      if (!press || e.pointerId !== press.id) return;
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      const distance = Math.hypot(dx, dy);
      const p = pull.current;
      if (!p.held && distance < DRAG.start) return;
      p.held = true;
      // the room follows the hand, so the view turns the other way
      const perPx = DRAG.turn / Math.max(el.clientWidth, 480);
      p.yaw.jump(soft(dx * perPx, DRAG.max));
      p.pitch.jump(soft(dy * perPx, DRAG.maxPitch));
      setAim({ dragging: true, target: distance < DRAG.pick ? null : towards(-dx, dy, distance * perPx * DRAG.reach) });
    };
    const release = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      press = null;
      el.style.cursor = "grab";
      const { dragging, target } = getAim();
      pull.current.held = false;
      if (dragging && target && e.type === "pointerup") go(target);
      else setAim({ dragging: false, target: null });
    };
    el.style.cursor = "grab";
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);

    /** The events (rather than go) also wake the drawing when the pointer is over page content. */
    const zoom = (inwards: boolean) => {
      if (!inwards) return leaveStop();
      const { x, y } = mouse.current;
      const { hovered } = getAim();
      const next = hovered ?? (getFocus().place === HOME ? towards(x || 0.01, -y, Math.hypot(x, y) * 0.5) : null);
      if (next) goTo(next);
    };
    let scrolled = 0;
    let spent = false;
    let lastWheel = 0;
    let lastStep = -Infinity;
    const wheel = (e: WheelEvent) => {
      // a pinch on a trackpad arrives as a wheel with ctrlKey; left alone it would enlarge the whole page
      if (e.ctrlKey) e.preventDefault();
      if (scrollsItself(e.target) && !e.ctrlKey) return;
      const now = performance.now();
      const dy = e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 300 : 1);
      if (now - lastWheel > ZOOM.quiet || (Math.abs(dy) >= ZOOM.notch && now - lastStep > ZOOM.pause)) {
        scrolled = 0;
        spent = false;
      }
      lastWheel = now;
      if (spent || now - lastStep < ZOOM.pause) return;
      scrolled += dy;
      if (Math.abs(scrolled) < ZOOM.scroll) return;
      spent = true;
      lastStep = now;
      zoom(scrolled < 0);
    };
    // on the window, because the laptop's desktop and the menu lie over the canvas
    window.addEventListener("wheel", wheel, { passive: false });

    let fingers = 0;
    const spread = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const touch = (e: TouchEvent) => {
      if (e.touches.length !== 2) {
        fingers = 0;
        return;
      }
      if (e.target instanceof Element && e.target.closest("dialog, [role=dialog]")) return;
      if (e.cancelable) e.preventDefault();
      if (e.type === "touchstart") {
        // two fingers are not a drag
        press = null;
        pull.current.held = false;
        setAim({ dragging: false, target: null });
        fingers = spread(e.touches);
      } else if (fingers) {
        const change = spread(e.touches) / fingers - 1;
        if (Math.abs(change) < ZOOM.pinch) return;
        fingers = 0;
        zoom(change > 0);
      }
    };
    window.addEventListener("touchstart", touch, { passive: false });
    window.addEventListener("touchmove", touch, { passive: false });

    const ALONG: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    const UPWARDS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1 };
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, select, [contenteditable], [role=dialog]")) return;
      if (e.key === "Escape") return back();
      const step = ALONG[e.key];
      const up = UPWARDS[e.key];
      if (!step && !up) return;
      e.preventDefault();
      const next = step ? alongside(getFocus().place, step) : towards(0, up, 0);
      if (next) go(next);
    };
    window.addEventListener("keydown", key);

    return () => {
      glide.current = null;
      window.removeEventListener("room:goto", onGoto);
      window.removeEventListener("room:leave", back);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", release);
      el.removeEventListener("pointercancel", release);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("touchmove", touch);
      window.removeEventListener("keydown", key);
    };
  }, [camera, gl, onReady]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const g = goal.current;
    const c = cam.current;

    const way = glide.current;
    if (way) {
      if (way.delay > 0) way.delay -= dt;
      else {
        way.progress.step(1, way.pace, dt);
        const u = THREE.MathUtils.clamp(way.progress.value, 0, 1);
        way.curve.getPointAt(u, g.position);
        g.yaw = THREE.MathUtils.lerp(way.from.yaw, way.to.yaw, u);
        g.pitch = THREE.MathUtils.lerp(way.from.pitch, way.to.pitch, u);
        g.fov = THREE.MathUtils.lerp(way.from.fov, way.to.fov, u);
        if (u > MOTION.arrival) setFocus(getFocus().place, true);
        if (u > 0.9995) glide.current = null;
      }
    }

    const most = getFocus().place === HOME ? LOOK.home : LOOK.place;
    const l = lean.current;
    l.yaw.step(-mouse.current.x * most.yaw, LOOK.pace, dt);
    l.pitch.step(-mouse.current.y * most.pitch, LOOK.pace, dt);
    const p = pull.current;
    if (!p.held) {
      p.yaw.step(0, DRAG.back, dt);
      p.pitch.step(0, DRAG.back, dt);
    }

    c.x.step(g.position.x, MOTION.follow, dt);
    c.y.step(g.position.y, MOTION.follow, dt);
    c.z.step(g.position.z, MOTION.follow, dt);
    c.yaw.step(g.yaw + l.yaw.value + p.yaw.value, MOTION.follow, dt);
    c.pitch.step(g.pitch + l.pitch.value + p.pitch.value, MOTION.follow, dt);
    c.fov.step(g.fov, MOTION.follow, dt);
    camera.position.set(c.x.value, c.y.value, c.z.value);
    camera.rotation.set(c.pitch.value, c.yaw.value, 0, "YXZ");
    if (Math.abs(camera.fov - c.fov.value) > 0.01) {
      camera.fov = c.fov.value;
      camera.updateProjectionMatrix();
    }
  });

  return <StopTargets />;
}
