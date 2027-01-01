import type { ReactNode } from 'react';
import { contact, ep, streaming } from '../shared/content';
import { Bio } from './Bio';
import { Icon } from './Icon';
import { Mail } from './Mail';
import { Photo } from './Photo';
import { Shows } from './Shows';
import { Watch } from './Watch';

export function App() {
  return (
    <>
      <header className="hero">
        <h1>badsoma</h1>
      </header>

      <main className="panes">
        <Pane id="listen">
          <iframe className="player" src={ep.player} title={`${ep.title} EP on Bandcamp`} />
        </Pane>
        <Pane id="shows">
          <Shows />
        </Pane>
        <Pane id="newsletter">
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
        <Pane id="bio">
          <Bio />
        </Pane>
      </main>

      <footer id="contact">
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
        <a href={contact.instagram.url}>{contact.instagram.handle}</a>
      </footer>
    </>
  );
}

function Pane({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} className="pane" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>
        <Icon name={id} />
        {id}
      </h2>
      {children}
    </section>
  );
}
