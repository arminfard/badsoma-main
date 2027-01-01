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
      { threshold: 0.6 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={ref} className="photo">
        <img className="bitmap" src={bitmap} alt="" width={560} height={315} loading="lazy" />
        <picture hidden={!colour}>
          <source type="image/avif" srcSet={`${avif1120} 1120w, ${avif2240} 2240w`} sizes="(min-width: 1200px) 1116px, 100vw" />
          <img
            src={jpg1120}
            alt="badsoma in front of a black curtain, all in black and wearing sunglasses. The one seated at the front holds a few sheets of paper."
            width={1120}
            height={630}
            loading="lazy"
          />
        </picture>
      </div>
      <button className="button toggle" onClick={() => setColour(!colour)}>
        {colour ? 'View in 1-bit' : 'View in color'}
      </button>
    </>
  );
}
