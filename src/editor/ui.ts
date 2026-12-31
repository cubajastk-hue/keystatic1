import { createElement as h, type ReactNode } from 'react';
import type { BasicFormField } from '@keystatic/core';
import './preview';
import { Prehled, prehledCss } from './prehled';

// Vzhled a nápověda administrace. Nic z toho se neukládá do obsahu webu.

const css = `
html.kui-theme, html .kui-theme {
  --kui-color-scale-slate1: #ffffff; --kui-color-scale-slate2: #f6f7f8; --kui-color-scale-slate3: #eceff1; --kui-color-scale-slate4: #e2e6e9; --kui-color-scale-slate5: #d6dbdf; --kui-color-scale-slate6: #c3cad0; --kui-color-scale-slate7: #98a2aa; --kui-color-scale-slate8: #66717a; --kui-color-scale-slate9: #55606a; --kui-color-scale-slate10: #2b333a; --kui-color-scale-slate11: #14181b;
  --kui-color-scale-indigo7: #8fb6f7; --kui-color-scale-indigo8: #5b93f3; --kui-color-scale-indigo9: #1f6fef; --kui-color-scale-indigo10: #1259cc; --kui-color-scale-indigo11: #1259cc;
  --ed-app: #f6f7f8; --ed-well: #eceff1; --ed-raised: #ffffff; --ed-soft: #f6f7f8; --ed-line: #d6dbdf; --ed-text: #14181b; --ed-muted: #55606a; --ed-link: #1259cc; --ed-accent: #1f6fef; --ed-accent-on: #1259cc; --ed-warn: #8a5200; --ed-bad: #b3261e;
}
html.kui-theme.kui-scheme--dark, html .kui-theme.kui-scheme--dark {
  --kui-color-scale-slate1: #0f1113; --kui-color-scale-slate2: #15181b; --kui-color-scale-slate3: #1d2125; --kui-color-scale-slate4: #262b30; --kui-color-scale-slate5: #30363c; --kui-color-scale-slate6: #3d444b; --kui-color-scale-slate7: #5d6770; --kui-color-scale-slate8: #8f99a2; --kui-color-scale-slate9: #a3acb4; --kui-color-scale-slate10: #cfd5da; --kui-color-scale-slate11: #eef1f3;
  --kui-color-scale-indigo7: #2c5aa8; --kui-color-scale-indigo8: #3b78dc; --kui-color-scale-indigo9: #1f6fef; --kui-color-scale-indigo10: #3a82f5; --kui-color-scale-indigo11: #8db8ff;
  --ed-app: #0f1113; --ed-well: #1a1d21; --ed-raised: #262b30; --ed-soft: #15181b; --ed-line: #30363c; --ed-text: #eef1f3; --ed-muted: #a3acb4; --ed-link: #8db8ff; --ed-accent: #1f6fef; --ed-accent-on: #1259cc; --ed-warn: #f2b866; --ed-bad: #ff9b93;
}
@media (prefers-color-scheme: dark) { html.kui-theme.kui-scheme--auto, html .kui-theme.kui-scheme--auto {
  --kui-color-scale-slate1: #0f1113; --kui-color-scale-slate2: #15181b; --kui-color-scale-slate3: #1d2125; --kui-color-scale-slate4: #262b30; --kui-color-scale-slate5: #30363c; --kui-color-scale-slate6: #3d444b; --kui-color-scale-slate7: #5d6770; --kui-color-scale-slate8: #8f99a2; --kui-color-scale-slate9: #a3acb4; --kui-color-scale-slate10: #cfd5da; --kui-color-scale-slate11: #eef1f3;
  --kui-color-scale-indigo7: #2c5aa8; --kui-color-scale-indigo8: #3b78dc; --kui-color-scale-indigo9: #1f6fef; --kui-color-scale-indigo10: #3a82f5; --kui-color-scale-indigo11: #8db8ff;
  --ed-app: #0f1113; --ed-well: #1a1d21; --ed-raised: #262b30; --ed-soft: #15181b; --ed-line: #30363c; --ed-text: #eef1f3; --ed-muted: #a3acb4; --ed-link: #8db8ff; --ed-accent: #1f6fef; --ed-accent-on: #1259cc; --ed-warn: #f2b866; --ed-bad: #ff9b93;
} }
.kui-theme ::-webkit-scrollbar, .pr::-webkit-scrollbar { width: 12px; height: 12px; }
.kui-theme ::-webkit-scrollbar-track { background: transparent; }
.kui-theme ::-webkit-scrollbar-thumb { background: var(--kui-color-scale-slate6); border: 3px solid transparent; background-clip: padding-box; border-radius: 8px; }
.ed-guide, .ed-group { font-family: var(--kui-typography-font-family-base); color: var(--ed-text); }
.ed-guide { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 16px 20px; background: var(--ed-soft); border: 1px solid var(--ed-line); border-radius: 8px; }
.ed-guide p { flex: 1 1 18rem; margin: 0; font-size: 15px; line-height: 1.5; }
.ed-guide small { display: block; margin-top: 4px; font-size: 13px; color: var(--ed-muted); }
.ed-guide a { display: inline-flex; align-items: center; min-height: 40px; font-size: 15px; font-weight: 600; color: var(--ed-link); text-underline-offset: 3px; }
.ed-guide a:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.ed-group { padding-top: 20px; border-top: 1px solid var(--ed-line); }
.ed-group h3 { margin: 0; font-size: 18px; line-height: 1.3; font-weight: 700; }
.ed-group p { margin: 4px 0 0; font-size: 14px; line-height: 1.5; color: var(--ed-muted); }
`;

// Tento soubor čte i samotný web na serveru, vzhled se ale týká jen administrace v prohlížeči.
if (typeof document !== 'undefined' && !document.getElementById('editor-theme')) {
  const style = document.createElement('style');
  style.id = 'editor-theme';
  style.textContent = css + prehledCss;
  (globalThis as any).__prehled = Prehled;
  document.head.append(style);
  document.documentElement.lang = 'cs';
  document.title = 'Editor webu | Umber Studio';
}

// Pole, které nic neukládá, jen ukáže text mezi ostatními poli.
const display = (render: () => ReactNode): BasicFormField<null> => ({
  kind: 'form',
  Input: () => h('div', null, render()),
  defaultValue: () => null,
  parse: () => null,
  serialize: () => ({ value: undefined }),
  validate: () => null,
  reader: { parse: () => null },
});

/** Rámeček nahoře ve formuláři: co se tu upravuje a odkaz na místo na webu. */
export const guide = (text: string, href: string) =>
  display(() =>
    h('div', { className: 'ed-guide' },
      h('p', null, text, h('small', null, 'Změny potvrďte tlačítkem Uložit. Na webu se objeví zhruba do dvou minut.')),
      h('a', { href, target: '_blank', rel: 'noopener' }, 'Zobrazit na webu')
    )
  );

/** Mezititulek, který rozdělí delší formulář na části. */
export const group = (title: string, text?: string) =>
  display(() => h('div', { className: 'ed-group' }, h('h3', null, title), text ? h('p', null, text) : null));

export const BrandMark = ({ colorScheme }: { colorScheme: 'light' | 'dark' }) => {
  const dark = colorScheme === 'dark';
  return h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', 'aria-hidden': true },
    h('rect', { x: 1, y: 1, width: 22, height: 22, rx: 6, fill: dark ? '#eef1f3' : '#16191c' }),
    h('path', { d: 'M8 7v5.5a4 4 0 0 0 8 0V7', fill: 'none', stroke: dark ? '#16191c' : '#fff', strokeWidth: 2.6, strokeLinecap: 'round' })
  );
};
