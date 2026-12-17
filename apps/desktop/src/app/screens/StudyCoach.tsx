import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { isCZError } from '../../ipc/client';
import { useIpc } from '../ipc-context';

interface TimeRange { start: number; end: number }
type CalendarReader = (from: number, to: number) => Promise<TimeRange[]>;
interface CoachModule {
  mountCoach: (root: ShadowRoot, calendar: CalendarReader) => () => void;
}

function isCoach(value: unknown): value is CoachModule {
  return typeof value === 'object' && value !== null && 'mountCoach' in value && typeof value.mountCoach === 'function';
}

/** The personal profile has its own encryption key. No write-capable client enters it. */
export function Component() {
  const client = useIpc();
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    let stopped = false;
    let dispose: (() => void) | undefined;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = './coach/coach.css';
    const surface = document.createElement('div');
    surface.className = 'coach-root';
    const main = document.createElement('div');
    main.id = 'app';
    main.tabIndex = -1;
    main.textContent = 'Opening personal study…';
    const alert = document.createElement('p');
    alert.id = 'error';
    alert.setAttribute('role', 'alert');
    surface.append(main, alert);
    root.replaceChildren(css, surface);

    const isStopped = () => stopped;
    const calendar: CalendarReader = async (from, to) => {
      if (stopped || !Number.isSafeInteger(from) || !Number.isSafeInteger(to) ||
          from < 0 || to <= from || to - from > 370 * 86400000) throw new Error('Invalid calendar range.');
      const result = await client.invoke('calendar.list', { from, to });
      if (isCZError(result) || isStopped()) throw new Error('Calendar unavailable.');
      return result.result.events.map(({ start, end }) => ({ start, end }));
    };
    async function load() {
      // A fixed, bundled module shared with the standalone offline study page.
      const path = new URL('./coach/app.mjs', document.baseURI).href;
      const module: unknown = await import(/* @vite-ignore */ path);
      if (stopped) return;
      if (!isCoach(module)) throw new Error('Coach unavailable.');
      dispose = module.mountCoach(root, calendar);
    }
    void load().catch(() => {
      if (!stopped) main.textContent = 'Study coach could not open. Return to Mission Control and retry.';
    });
    return () => {
      stopped = true;
      dispose?.();
      root.replaceChildren();
    };
  }, [client]);
  return (
    <div className="stack">
      <div><Link to="/">Mission Control</Link> / Personal study</div>
      <div ref={container} />
      <p>Private practice is separate from course credit. Leaving this screen locks your profile.</p>
    </div>
  );
}
