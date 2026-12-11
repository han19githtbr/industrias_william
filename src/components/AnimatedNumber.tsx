"use client";

import { useEffect, useRef, useState } from "react";

export default function AnimatedNumber({
  value,
  decimals = 0,
  duration = 420,
}: {
  value: number;
  decimals?: number;
  duration?: number;
}) {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const start = currentRef.current;
    const target = value;
    if (Math.abs(target - start) < 0.0001) {
      currentRef.current = target;
      return;
    }

    const startTime = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = start + (target - start) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{display.toFixed(decimals)}</>;
}
