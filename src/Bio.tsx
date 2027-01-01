import { useEffect, useRef, useState } from 'react';
import { bio } from '../shared/content';

const DURATION = 5000;

/** Types itself out once per page load, starting when it scrolls into view. */
export function Bio() {
  const ref = useRef<HTMLDivElement>(null);
  // Starts complete, so the text is there without JavaScript or with reduced motion.
  const [typed, setTyped] = useState(bio.length);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setTyped(0);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const type = (now: number) => {
          const progress = Math.min(1, Math.max(0, now - start) / DURATION);
          setTyped(Math.floor(progress * bio.length));
          if (progress < 1) frame = requestAnimationFrame(type);
        };
        frame = requestAnimationFrame(type);
      },
      { threshold: 0.5 },
    );
    observer.observe(ref.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="bio">
      <p className="sr-only">{bio}</p>
      {/* The untyped rest stays in place, invisible, so lines never rewrap while typing. */}
      <p aria-hidden="true">
        {bio.slice(0, typed)}
        <span className="cursor" />
        <span className="untyped">{bio.slice(typed)}</span>
      </p>
    </div>
  );
}
