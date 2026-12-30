import { createElement as h, type ReactNode } from 'react';
import type { BasicFormField } from '@keystatic/core';
import './preview';

// Vzhled a nápověda administrace. Nic z toho se neukládá do obsahu webu.

const css = `
html .kui-theme {
  --kui-color-scale-indigo7: #c79a7c;
  --kui-color-scale-indigo8: #a8714c;
  --kui-color-scale-indigo9: #7a4526;
  --kui-color-scale-indigo10: #653819;
  --kui-color-scale-indigo11: #7a4526;
  --ed-line: #d9d0c8; --ed-soft: #f5f0eb; --ed-text: #2b1a11; --ed-muted: #6b5548; --ed-link: #7a4526;
}
html .kui-theme.kui-scheme--dark {
  --kui-color-scale-indigo7: #8a5a3c;
  --kui-color-scale-indigo8: #a8714c;
  --kui-color-scale-indigo9: #9a5a33;
  --kui-color-scale-indigo10: #b06c42;
  --kui-color-scale-indigo11: #e6b591;
  --ed-line: #4a3a30; --ed-soft: #2a211c; --ed-text: #f5ede6; --ed-muted: #c9b8ab; --ed-link: #e6b591;
}
@media (prefers-color-scheme: dark) {
  html .kui-theme.kui-scheme--auto {
    --kui-color-scale-indigo7: #8a5a3c;
    --kui-color-scale-indigo8: #a8714c;
    --kui-color-scale-indigo9: #9a5a33;
    --kui-color-scale-indigo10: #b06c42;
    --kui-color-scale-indigo11: #e6b591;
    --ed-line: #4a3a30; --ed-soft: #2a211c; --ed-text: #f5ede6; --ed-muted: #c9b8ab; --ed-link: #e6b591;
  }
}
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
  style.textContent = css;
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
    h('rect', { x: 5, y: 5, width: 19, height: 19, fill: '#9a5a33' }),
    h('rect', { width: 20, height: 20, fill: dark ? '#fff' : '#2b1a11' }),
    h('path', { d: 'M5.5 4.5v6a4.5 4.5 0 0 0 9 0v-6', fill: 'none', stroke: dark ? '#2b1a11' : '#fff', strokeWidth: 3 })
  );
};
