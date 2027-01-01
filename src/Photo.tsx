import { useEffect, useRef, useState } from 'react';
import avif1120 from './assets/press-1120.avif';
import jpg1120 from './assets/press-1120.jpg';
import bitmap from './assets/press-1bit.png';
import avif2240 from './assets/press-2240.avif';

/** The press photo: a bitmap until it scrolls into view, then it dithers into colour. */
export function Photo() {
  const ref = useRef<HTMLDivElement>(null);
  const [colour, setColour] = useState(true);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setColour(false);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setColour(true);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={ref} className="photo">
        <img className="bitmap" src={bitmap} alt="" width={558} height={371} loading="lazy" />
        <picture hidden={!colour}>
          <source type="image/avif" srcSet={`${avif1120} 1120w, ${avif2240} 2240w`} sizes="(min-width: 1200px) 1116px, 100vw" />
          <img
            src={jpg1120}
            alt="The four members of badsoma from behind at night, climbing and hanging off a chain-link fence. The one on the right holds up a white rabbit mask."
            width={1120}
            height={744}
            loading="lazy"
          />
        </picture>
      </div>
      <button className="toggle" role="switch" aria-checked={colour} onClick={() => setColour(!colour)}>
        Color
        <span className="track" />
      </button>
    </>
  );
}
