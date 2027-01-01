import { useState } from 'react';
import avif1120 from './assets/press-1120.avif';
import jpg1120 from './assets/press-1120.jpg';
import bitmap from './assets/press-1bit.png';
import avif2240 from './assets/press-2240.avif';

/** The press photo: a bitmap until the visitor switches it to colour. */
export function Photo() {
  const [colour, setColour] = useState(false);

  return (
    <>
      <div className="photo">
        <img
          className="bitmap"
          src={bitmap}
          alt="The four members of badsoma from behind at night, climbing and hanging off a chain-link fence. The one on the right holds up a white rabbit mask."
          width={271}
          height={180}
          loading="lazy"
        />
        <picture hidden={!colour}>
          <source type="image/avif" srcSet={`${avif1120} 1120w, ${avif2240} 2240w`} sizes="(min-width: 1200px) 1116px, 100vw" />
          <img
            src={jpg1120}
            alt=""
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
