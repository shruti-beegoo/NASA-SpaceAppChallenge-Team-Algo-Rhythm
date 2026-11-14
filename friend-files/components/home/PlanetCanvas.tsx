"use client";

import { useEffect, useRef } from "react";

type Props = { className?: string };

/**
 * Fixed full-viewport WebGL planet. Three.js is loaded lazily on the client
 * so it never runs during server rendering.
 */
export default function PlanetCanvas({ className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("./planetScene")
      .then(({ createPlanetScene }) => {
        if (cancelled) return;
        try {
          dispose = createPlanetScene(canvas, { reducedMotion });
        } catch (error) {
          // WebGL unavailable: the page still works over the plain background.
          console.warn("[planet] WebGL scene disabled", error);
        }
      })
      .catch((error) => console.warn("[planet] failed to load scene module", error));

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
