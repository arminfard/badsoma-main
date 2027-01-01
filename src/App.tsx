import { type ReactNode, useEffect } from 'react';
import { contact, ep, streaming } from '../shared/content';
import wordmark from './assets/wordmark.png';
import { Mail } from './Mail';
import { Photo } from './Photo';
import { Shows } from './Shows';
import { Watch } from './Watch';

const PANES = ['listen', 'shows', 'mail', 'stream', 'photo', 'watch'];

export function App() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).closest('input')) return;
      const pane = PANES[Number(event.key) - 1];
      if (pane) document.querySelector<HTMLAnchorElement>(`.keys a[href="#${pane}"]`)?.click();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <header className="hero">
        <h1>
          <img src={wordmark} alt="badsoma" width={103} height={44} />
        </h1>
        <p>Indie rock from Los Angeles</p>
      </header>

      <main className="panes">
        <Pane id="listen">
          <iframe className="player" src={ep.player} title={`${ep.title} EP on Bandcamp`} />
          <p>
            The self-titled EP, out since {ep.released}.{' '}
            <a href={ep.url}>Buy it on Bandcamp</a>
          </p>
        </Pane>
        <Pane id="shows">
          <Shows />
        </Pane>
        <Pane id="mail">
          <Mail />
        </Pane>
        <Pane id="stream">
          <ul className="links">
            {streaming.map(({ name, url }) => (
              <li key={name}>
                <a className="button" href={url}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </Pane>
        <Pane id="photo">
          <Photo />
        </Pane>
        <Pane id="watch">
          <Watch />
        </Pane>
      </main>

      <footer id="contact">
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
        <a href={contact.instagram.url}>{contact.instagram.handle}</a>
      </footer>

      <nav className="keys" aria-label="Sections">
        {PANES.map((pane, i) => (
          <a key={pane} href={`#${pane}`} aria-keyshortcuts={String(i + 1)}>
            <kbd aria-hidden="true">{i + 1}</kbd>
            <span>{pane}</span>
          </a>
        ))}
      </nav>
    </>
  );
}

function Pane({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} className="pane" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{id}</h2>
      {children}
    </section>
  );
}
