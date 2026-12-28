// Constellation Preloader by Dot: https://bydot.co/component/constellation-preloader

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useTransform, type MotionStyle, type TargetAndTransition } from "motion/react";

// Whether the visitor asked for less motion. Read through useSyncExternalStore so the server render
// and hydration agree (framer-motion's useReducedMotion reads it on the first browser render, which
// React reports as a hydration error); the real value follows straight after hydration.
const motionQuery = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (onChange: () => void) => {
  const mq = window.matchMedia(motionQuery);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const usePrefersReducedMotion = () =>
  useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);

export type ConstellationExitStyle = "expand" | "collapse" | "fade";

export interface ConstellationPreloaderProps {
  /** Dots on the ring (8–16) */
  dots?: number;
  /** Seconds each shape holds */
  stepDuration?: number;
  /** Size of the figure in px; it shrinks on small screens */
  size?: number;
  backgroundColor?: string;
  /** Dots and lines */
  color?: string;
  /** Opacity of the lines (0–1) */
  lineOpacity?: number;
  /** "expand": the last dot opens up to reveal the page · "collapse": the screen shrinks into the dot · "fade" */
  exitStyle?: ConstellationExitStyle;
  /** Seconds for the reveal */
  exitDuration?: number;
  /** Cover the viewport (true) or fill the nearest positioned parent (false) */
  fullscreen?: boolean;
  /** Prevent page scrolling while the preloader is visible (fullscreen only) */
  lockScroll?: boolean;
  showOncePerSession?: boolean;
  zIndex?: number;
  /** Added for Escape: opens the page straight away */
  skip?: boolean;
  onComplete?: () => void;
  className?: string;
}

const OUT = [0.22, 1, 0.36, 1] as const;
const IN_OUT = [0.76, 0, 0.24, 1] as const;

// Figure in a 240-unit box centred on 0,0
const R = 96;
const DOT_R = 4.4;
type P = readonly [number, number];
const polar = (deg: number, radius: number): P => {
  const a = (deg * Math.PI) / 180;
  // Rounded so the server-rendered HTML and the browser write the same numbers (no hydration mismatch)
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return [round(Math.cos(a) * radius), round(Math.sin(a) * radius)];
};

const SESSION_KEY = "dot-constellation-preloader-shown";
const noopSubscribe = () => () => {};
function readShownThisSession() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "true";
  } catch {
    return false; // storage blocked: just play
  }
}

/** 0 one dot · 1 ring · 2 star · 3 sunburst · 4 back to one dot · 5 reveal · 6 done */
type Phase = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Fullscreen preloader: one dot bursts into a ring of dots around a centre dot, a thread runs from
 * dot to dot and weaves a star, then spokes reach out from the centre to every dot and the whole
 * figure turns one step. It all folds back into one dot, which opens up to reveal the page.
 * Pauses while offscreen.
 */
export function ConstellationPreloader({
  dots = 12,
  stepDuration = 1.2,
  size = 220,
  backgroundColor = "#000000",
  color = "#FFFFFF",
  lineOpacity = 0.8,
  exitStyle = "expand",
  exitDuration = 0.9,
  fullscreen = true,
  lockScroll = true,
  showOncePerSession = false,
  zIndex = 9999,
  skip: leaveNow = false,
  onComplete,
  className,
}: ConstellationPreloaderProps) {
  const reduceMotion = usePrefersReducedMotion();
  const n = Math.max(8, Math.min(16, Math.round(dots)));
  const step = Math.max(0.5, stepDuration);

  const [phase, setPhase] = useState<Phase>(0);
  const exit = reduceMotion ? "fade" : exitStyle;

  // "expand": a hole opens from the centre dot (a radial mask whose radius grows to every corner)
  const hole = useMotionValue(0);
  const holeEdge = useTransform(hole, (v) => (v === 0 ? 0 : v + 0.4));
  const mask = useMotionTemplate`radial-gradient(circle at 50% 50%, transparent ${hole}%, #000 ${holeEdge}%)`;
  useEffect(() => {
    if (phase !== 5 || exit !== "expand") return;
    const controls = animate(hole, 100, {
      duration: exitDuration,
      ease: [0.7, 0, 0.2, 1],
    });
    return () => controls.stop();
  }, [phase, exit, exitDuration, hole]);

  useEffect(() => {
    if (leaveNow) setPhase((p) => (p < 5 ? 5 : p));
  }, [leaveNow]);

  const [inView, setInView] = useState(true);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  const shownThisSession = useSyncExternalStore(noopSubscribe, readShownThisSession, () => false);
  const skipped = showOncePerSession && shownThisSession && phase === 0;
  useEffect(() => {
    if (skipped) onCompleteRef.current?.();
  }, [skipped]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!fullscreen || !lockScroll || phase === 6 || skipped) return;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = previous;
    };
  }, [fullscreen, lockScroll, phase, skipped]);

  // Pause while offscreen until the fold back; after that always finish (the exit moves the
  // preloader out of view, which must not stall it)
  const paused = phase < 4 && !inView;

  // One shape at a time, then fold back, reveal and finish. The star holds a little longer while
  // its thread is drawn.
  useEffect(() => {
    if (skipped || paused || phase === 6) return;
    const ms = phase === 0 ? step * 650 : phase === 2 ? step * 1000 + 400 : phase < 4 ? step * 1000 : phase === 4 ? 650 : exitDuration * 1000 + 80;
    const timer = setTimeout(() => {
      if (phase === 5) {
        if (showOncePerSession) {
          try {
            sessionStorage.setItem(SESSION_KEY, "true");
          } catch {
            // ignore: worst case it shows again
          }
        }
        onCompleteRef.current?.();
      }
      setPhase((p) => (p + 1) as Phase);
    }, ms);
    return () => clearTimeout(timer);
  }, [phase, paused, skipped, step, exitDuration, showOncePerSession]);

  if (phase === 6 || skipped) return null;

  const revealing = phase === 5;
  const shaped = phase >= 1 && phase <= 3;
  const bloom = phase === 3;
  // Where each ring dot sits: on the ring, or at the centre before and after
  const pos = (i: number): P => (shaped ? polar(-90 + (360 / n) * i, R) : [0, 0]);
  const points = Array.from({ length: n }, (_, i) => pos(i));
  // The star: each dot to the one `skip` places on, drawn one chord after another like a thread
  // (a step that shares no factor with the dot count, so one thread visits every dot)
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let skip = Math.floor(n / 2) - 1;
  while (skip > 2 && gcd(n, skip) !== 1) skip--;
  const order = Array.from({ length: n }, (_, k) => (k * skip) % n);
  const threadTime = 0.9 + step * 0.3;

  const move = (i: number) =>
    reduceMotion ? { duration: 0.3 } : phase === 1 ? { duration: 0.85, ease: OUT, delay: i * 0.025 } : { duration: 0.55, ease: IN_OUT };
  const lineStyle = {
    stroke: color,
    strokeOpacity: lineOpacity,
    strokeWidth: 1.1,
    vectorEffect: "non-scaling-stroke" as const,
    fill: "none",
    strokeLinecap: "round" as const,
  };
  const dotR = revealing && exit !== "collapse" ? 0 : phase === 0 || phase === 4 ? DOT_R * 1.3 : DOT_R;

  const reveal: TargetAndTransition = !revealing
    ? { opacity: 1, clipPath: "circle(150% at 50% 50%)" }
    : exit === "collapse"
      ? { clipPath: "circle(0% at 50% 50%)" }
      : exit === "fade"
        ? { opacity: 0 }
        : {};

  const root: MotionStyle = {
    position: fullscreen ? "fixed" : "absolute",
    inset: 0,
    zIndex,
    overflow: "hidden",
    containerType: "size",
    background: backgroundColor,
    userSelect: "none",
    WebkitUserSelect: "none",
    pointerEvents: revealing ? "none" : "auto",
    ...(exit === "expand" ? { maskImage: mask, WebkitMaskImage: mask } : {}),
  };

  return (
    <motion.div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Loading"
      aria-busy={!revealing}
      className={className}
      initial={false}
      animate={reveal}
      transition={{ duration: revealing ? exitDuration : 0, ease: IN_OUT }}
      style={root}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: `min(${size}px, 50cqmin)`,
          aspectRatio: "1",
          transform: "translate(-50%, -50%)",
        }}
      >
        <svg
          viewBox="-120 -120 240 240"
          aria-hidden
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            overflow: "visible",
          }}
        >
          {/* A ripple while it's a single dot */}
          {phase === 0 && !reduceMotion && (
            <motion.circle
              cx={0}
              cy={0}
              fill="none"
              stroke={color}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              initial={{ r: DOT_R, opacity: 0.6 }}
              animate={{ r: 40, opacity: 0 }}
              transition={{
                duration: Math.max(0.6, step * 0.65),
                ease: "easeOut",
                delay: 0.15,
              }}
            />
          )}

          {/* Everything below turns one dot-step in the sunburst */}
          <motion.g
            initial={false}
            animate={{ rotate: phase >= 3 ? 360 / n : 0 }}
            transition={phase === 3 && !reduceMotion ? { duration: 0.9, ease: IN_OUT, delay: 0.35 } : { duration: 0 }}
          >
            {/* Sunburst: spokes from the centre to every dot */}
            {points.map((_, i) => {
              const [x, y] = polar(-90 + (360 / n) * i, R);
              return (
                <motion.line
                  key={`s${i}`}
                  x1={0}
                  y1={0}
                  x2={x}
                  y2={y}
                  {...lineStyle}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{
                    pathLength: bloom ? 1 : 0,
                    opacity: bloom ? 1 : 0,
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0.3 }
                      : bloom
                        ? {
                            pathLength: {
                              duration: 0.5,
                              ease: OUT,
                              delay: i * 0.02,
                            },
                            opacity: { duration: 0.15, delay: i * 0.02 },
                          }
                        : { duration: 0.3 }
                  }
                />
              );
            })}

            {/* Star: a thread from dot to dot */}
            {order.map((a, k) => {
              const b = order[(k + 1) % n];
              const on = phase === 2 || bloom;
              return (
                <motion.line
                  key={`c${a}-${b}`}
                  {...lineStyle}
                  initial={{
                    x1: 0,
                    y1: 0,
                    x2: 0,
                    y2: 0,
                    pathLength: 0,
                    opacity: 0,
                  }}
                  animate={{
                    x1: points[a][0],
                    y1: points[a][1],
                    x2: points[b][0],
                    y2: points[b][1],
                    pathLength: on ? 1 : 0,
                    opacity: on ? 1 : 0,
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0.3 }
                      : {
                          default: move(a),
                          pathLength:
                            phase === 2
                              ? {
                                  duration: threadTime / n + 0.12,
                                  ease: "linear",
                                  delay: (k * threadTime) / n,
                                }
                              : { duration: 0.3 },
                          opacity: phase === 2 ? { duration: 0.05, delay: (k * threadTime) / n } : { duration: 0.3 },
                        }
                  }
                />
              );
            })}

            {/* Centre dot, then the ring */}
            <motion.circle fill={color} cx={0} cy={0} initial={{ r: 0 }} animate={{ r: dotR }} transition={{ duration: 0.45, ease: OUT }} />
            {points.map(([x, y], i) => (
              <motion.circle
                key={`d${i}`}
                fill={color}
                initial={{ cx: 0, cy: 0, r: 0 }}
                animate={{
                  cx: x,
                  cy: y,
                  r: phase === 0 ? 0 : shaped ? DOT_R : dotR,
                }}
                transition={move(i)}
              />
            ))}
          </motion.g>
        </svg>
      </div>
    </motion.div>
  );
}

export default ConstellationPreloader;
