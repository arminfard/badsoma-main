import { useState } from 'react';
import { video } from '../shared/content';
import { Icon } from './Icon';
import still from './assets/coffee-pot-1bit.png';

/** A 1-bit still that becomes the YouTube player when pressed, so YouTube loads only if wanted. */
export function Watch() {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        className="video"
        src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
        title={`${video.title} on YouTube`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }

  return (
    <a
      className="video"
      aria-label={`Play ${video.title}`}
      href={`https://www.youtube.com/watch?v=${video.id}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        setPlaying(true);
      }}
    >
      <img className="bitmap" src={still} alt="" width={558} height={314} loading="lazy" />
      <span className="button">
        <Icon name="play" />
      </span>
    </a>
  );
}
