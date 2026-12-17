import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderWithIpc } from '../../test/render';
import { MissionControl } from './MissionControl';

const root = join(import.meta.dirname, '../../../public/coach');

it('opens personal study from Mission Control without replacing formal course controls', async () => {
  renderWithIpc(<MissionControl />);
  await screen.findByText('Distinguish authentication/authorization');
  const link = screen.getByRole('link', { name: 'Open private study coach' });
  expect(link).toHaveAttribute('href', './coach/index.html');
  expect(screen.getByText('Credited today')).toBeInTheDocument();
});

it('ships a local module and stylesheet with a return link and a network-blocking policy', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  expect(doc.querySelector('a')?.getAttribute('href')).toBe('../index.html#/');
  expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content'))
    .toContain("connect-src 'none'");
  const script = doc.querySelector('script[type="module"]')?.getAttribute('src');
  const css = doc.querySelector('link[rel="stylesheet"]')?.getAttribute('href');
  expect(script).toBe('./app.mjs');
  expect(css).toBe('./coach.css');
  for (const relative of [script, css]) {
    if (!relative) throw new Error('Missing coach asset reference');
    expect(readFileSync(join(root, relative), 'utf8').trim()).not.toBe('');
  }
});
