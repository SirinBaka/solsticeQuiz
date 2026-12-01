import { useEffect, useRef, useState } from "react";
import { getRevealTransform, type RevealDirection } from "./motion/motionHelper";
import { useReducedMotion } from "./motion/useReducedMotion";

export function Reveal({
  children,
  delay = 0,
  className = "",
  direction = "up",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  direction?: RevealDirection;
}) {
  const reducedMotion = useReducedMotion();
  const [hasRevealed, setHasRevealed] = useState(reducedMotion);
  const isVisible = hasRevealed || reducedMotion;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isVisible) return;
    const el = ref.current;
    if (!el) return;

    // Reveal immediately if IntersectionObserver is unavailable
    if (typeof IntersectionObserver === "undefined") {
      setHasRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.intersectionRatio > 0.05) {
          setHasRevealed(true);
          // Once revealed, stay visible and stop observing to prevent scroll-flicker
          observer.unobserve(entry.target);
        }
      },
      { threshold: [0, 0.05, 0.15], rootMargin: "0px 0px -30px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible]);

  return (
    <div
      ref={ref}
      onFocusCapture={() => setHasRevealed(true)}
      className={`transition-[translate,scale,opacity] duration-300 ease-[var(--ease-quick)] focus-within:transition-none ${isVisible ? "opacity-100" : "opacity-0"} ${getRevealTransform(direction, isVisible)} ${className}`}
      style={{ transitionDelay: isVisible && !reducedMotion ? `${delay}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}
