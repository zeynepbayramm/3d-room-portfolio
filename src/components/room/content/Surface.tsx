"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { roundedPlane } from "@/lib/geometry";

/** A clickable part of a surface, in canvas pixels. `href` opens a link, `onSelect` runs code. */
export type Region = { x: number; y: number; w: number; h: number; label: string; href?: string; onSelect?: () => void };

type Props = {
  /** size on the object, in metres */
  size: [number, number];
  /** canvas pixels */
  px: [number, number];
  /** Draws the surface and returns its clickable parts. Memoise it: a new function means a redraw. */
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => Region[];
  /** true while the camera stands in front of the object */
  active: boolean;
  /** heading and text for screen readers; the clickable parts are added as real buttons and links */
  title: string;
  text: string[];
  /** corner radius in metres; square without it */
  corner?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  /** the material; receives the drawn texture */
  children: (map: THREE.Texture) => ReactNode;
};

function follow(r: Region) {
  if (r.onSelect) r.onSelect();
  else if (r.href?.startsWith("mailto:")) window.location.href = r.href;
  else if (r.href) window.open(r.href, "_blank", "noopener,noreferrer");
}

/**
 * A page drawn on an object in the room. It is part of the 3D scene, so it keeps
 * its perspective and light while the camera moves. The same content is in the
 * page as visually hidden buttons and links, for keyboards and screen readers.
 */
export default function Surface({ size, px, draw, active, title, text, corner = 0, position, rotation, children }: Props) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const [pw, ph] = px;
  const [ring, setRing] = useState<string | null>(null);

  const { canvas, map } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = pw;
    canvas.height = ph;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return { canvas, map };
  }, [pw, ph]);
  useEffect(() => () => map.dispose(), [map]);
  const [sw, sh] = size;
  const rounded = useMemo(() => (corner ? roundedPlane(sw, sh, corner) : null), [sw, sh, corner]);

  // arriving in front of the object changes nothing in the picture, so it is not drawn and uploaded again
  const marked = active ? ring : null;
  const regions = useMemo(() => {
    const g = canvas.getContext("2d")!;
    g.clearRect(0, 0, pw, ph);
    const out = draw(g, pw, ph);
    const r = marked && out.find((o) => o.label === marked);
    if (r) {
      g.strokeStyle = "#2f6fde";
      g.lineWidth = Math.max(3, pw / 240);
      g.beginPath();
      g.roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
      g.stroke();
    }
    map.needsUpdate = true;
    return out;
  }, [canvas, map, draw, pw, ph, marked]);
  useEffect(() => invalidate(), [regions, invalidate]);

  const at = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    if (!e.uv) return undefined;
    const x = e.uv.x * pw;
    const y = (1 - e.uv.y) * ph;
    return regions.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  };
  const cursor = (c: string) => {
    gl.domElement.style.cursor = c;
  };
  // leaving the object while hovering a button must not leave the hand cursor behind
  useEffect(() => {
    if (active) return () => void (gl.domElement.style.cursor = "grab");
  }, [active, gl]);

  return (
    <group position={position} rotation={rotation}>
      <mesh
        onClick={(e) => {
          if (!active) return;
          e.stopPropagation();
          if (e.delta > 6) return; // that was a drag
          const r = at(e);
          if (r) follow(r);
        }}
        onPointerMove={(e) => {
          if (!active) return;
          // the click area behind this object would set the open hand again; stop first, as that also tells it the mouse has left
          e.stopPropagation();
          if (e.buttons === 0) cursor(at(e) ? "pointer" : "grab");
        }}
        onPointerOut={() => {
          if (active) cursor("grab");
        }}
      >
        {rounded ? <primitive object={rounded} attach="geometry" /> : <planeGeometry args={size} />}
        {children(map)}
      </mesh>
      {active && (
        <Html zIndexRange={[5, 0]}>
          {/* a key press on a button is also a click; without this the canvas takes it for a click on empty room and walks away */}
          <section className="sr-only" aria-label={title} onClick={(e) => e.stopPropagation()}>
            <h2>{title}</h2>
            {text.filter(Boolean).map((t, i) => (
              <p key={i}>{t}</p>
            ))}
            {regions.map((r) => {
              const focus = { onFocus: () => setRing(r.label), onBlur: () => setRing(null) };
              return r.href ? (
                <a key={r.label} href={r.href} target={r.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" {...focus}>
                  {r.label}
                </a>
              ) : (
                <button key={r.label} type="button" onClick={r.onSelect} {...focus}>
                  {r.label}
                </button>
              );
            })}
          </section>
        </Html>
      )}
    </group>
  );
}
