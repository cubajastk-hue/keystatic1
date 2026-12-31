import { createElement as h, useEffect, useRef, useState } from 'react';

// Úvodní obrazovka editoru: živá stránka a vedle ní seznam jejích částí.

type Item = { key: string; href: string; label: string };
type Props = { items: (Item | { title: string; children: Item[] })[]; go: (href: string) => void };

const parts: Record<string, { text: string; anchor?: string }> = {
  Hero: { text: 'Velký nadpis, text a živá ukázka' },
  Work: { text: 'Projekty s fotkami', anchor: 'work' },
  References: { text: 'Co o vás říkají klienti', anchor: 'references' },
  Pricing: { text: 'Balíčky a ceny', anchor: 'pricing' },
  Faq: { text: 'Otázky a odpovědi', anchor: 'faq' },
  Contact: { text: 'E-mail, telefon a tlačítko', anchor: 'contact' },
  Settings: { text: 'Jak web vypadá ve vyhledávání' },
};
const langs = [{ code: 'cs', name: 'Čeština', home: '/cs/' }, { code: 'en', name: 'Angličtina', home: '/' }];
const WIDTH = 1280; // stránka se ukazuje jako na počítači a zmenší se

export const prehledCss = `
.pr { box-sizing: border-box; height: 100%; overflow: auto; display: grid; grid-template-columns: minmax(17rem, 22rem) minmax(0, 1fr); gap: 32px; padding: 32px; font-family: var(--kui-typography-font-family-base, system-ui, sans-serif); color: var(--ed-text); background: var(--ed-app); }
.pr * { box-sizing: border-box; }
.pr__side { display: flex; flex-direction: column; min-width: 0; }
.pr h1 { margin: 0 0 24px; font-size: 28px; line-height: 1.15; font-weight: 650; letter-spacing: -0.02em; }
.ed-switch { display: flex; gap: 2px; padding: 3px; background: var(--ed-well); border-radius: 10px; }
.ed-switch button { flex: 1; min-height: 36px; padding: 0 14px; font: inherit; font-size: 14px; font-weight: 550; color: var(--ed-muted); background: transparent; border: 0; border-radius: 8px; cursor: pointer; }
.ed-switch button:hover { color: var(--ed-text); }
.ed-switch button[aria-pressed="true"] { color: var(--ed-text); background: var(--ed-raised); box-shadow: 0 1px 2px rgb(0 0 0 / 0.2); }
.pr ul { list-style: none; margin: 16px -12px 0; padding: 0; }
.pr li a { display: grid; grid-template-columns: 1fr auto; gap: 3px 12px; padding: 11px 12px; color: inherit; text-decoration: none; border-radius: 10px; }
.pr li a:hover, .pr li a:focus-visible { background: var(--ed-raised); }
.pr strong { font-size: 15px; font-weight: 600; }
.pr li span { grid-column: 1; font-size: 13px; line-height: 1.35; color: var(--ed-muted); }
.pr em { font-size: 13px; font-style: normal; font-weight: 550; color: var(--ed-warn); }
.pr__web { align-self: flex-start; margin-top: auto; padding: 12px 0; font-size: 14px; font-weight: 550; color: var(--ed-link); text-underline-offset: 3px; }
.pr :is(a, button):focus-visible { outline: 2px solid var(--ed-link); outline-offset: 2px; }
.pr__page { position: relative; min-height: 420px; overflow: hidden; background: var(--ed-well); border: 1px solid var(--ed-line); border-radius: 14px; }
.pr__page iframe { position: absolute; inset: 0 auto auto 0; border: 0; transform-origin: 0 0; pointer-events: none; }
.pr__google { position: absolute; inset: 0; display: grid; align-content: center; justify-items: start; gap: 6px; padding: 8%; font: 15px/1.5 Arial, sans-serif; color: #474747; background: #fff; }
.pr__google small { margin-bottom: 14px; font-size: 14px; }
.pr__google b { font-size: 24px; line-height: 1.3; font-weight: 400; color: #1a0dab; }
.pr__google p { max-width: 40rem; margin: 0; }
.pr__page button { position: absolute; inset: 0; width: 100%; background: transparent; border: 0; border-radius: inherit; cursor: pointer; }
.pr__page button span { position: absolute; right: 16px; bottom: 16px; padding: 12px 18px; font: 600 14px/1 var(--kui-typography-font-family-base, system-ui, sans-serif); color: #fff; background: var(--ed-accent); border-radius: 10px; box-shadow: 0 6px 20px rgb(0 0 0 / 0.3); }
.pr__page button:hover span { background: var(--ed-accent-on); }
@media (max-width: 1099px) { .pr { grid-template-columns: 1fr; padding: 20px; } .pr__page { display: none; } .pr__web { margin-top: 16px; } }
`;

function unsaved(): Record<string, unknown> {
  try { return JSON.parse(localStorage.getItem('nahled-zmeny') ?? '{}'); } catch { return {}; }
}

export function Prehled({ items, go }: Props) {
  const all = items.flatMap((item) => ('children' in item ? item.children : [item]));
  const [code, setCode] = useState(() => localStorage.getItem('prehled-jazyk') ?? 'cs');
  const lang = langs.find((item) => item.code === code) ?? langs[0];
  const [active, setActive] = useState('Hero');
  const [changed] = useState(unsaved);
  const [meta, setMeta] = useState({ title: '', text: '' });
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  const sections = all.flatMap((item) => {
    const name = item.href.split('/').pop() ?? '';
    const part = parts[name.slice(2)];
    return name.startsWith(lang.code) && part ? [{ ...item, name, id: name.slice(2), ...part, label: item.label.replace(/ \(..\)$/, '') }] : [];
  });
  const current = sections.find((item) => item.id === active) ?? sections[0];

  const scroll = (behavior: ScrollBehavior = 'smooth') => {
    const view = frame.current?.contentWindow;
    if (!view?.document?.body) return;
    const target = current?.anchor && view.document.getElementById(current.anchor);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    view.scrollTo({ top: target ? target.getBoundingClientRect().top + view.scrollY : 0, behavior: calm ? 'instant' : behavior });
  };
  useEffect(() => scroll(), [active]);
  useEffect(() => {
    const fit = () => {
      const { clientWidth, clientHeight } = box.current!;
      if (!clientWidth) return;
      const scale = clientWidth / WIDTH;
      Object.assign(frame.current!.style, { width: `${WIDTH}px`, height: `${clientHeight / scale}px`, transform: `scale(${scale})` });
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const open = (event: { preventDefault(): void; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean }, href: string) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    go(href);
  };

  return h('main', { className: 'pr' },
    h('div', { className: 'pr__side' },
      h('h1', null, 'Co chcete upravit?'),
      h('div', { className: 'ed-switch', role: 'group', 'aria-label': 'Jazyk webu' },
        langs.map((item) => h('button', {
          key: item.code, type: 'button', 'aria-pressed': item === lang,
          onClick: () => { localStorage.setItem('prehled-jazyk', item.code); setCode(item.code); },
        }, item.name))),
      h('ul', null, sections.map((item) =>
        h('li', { key: item.name },
          h('a', {
            href: item.href,
            onClick: (event: any) => open(event, item.href),
            onMouseEnter: () => setActive(item.id),
            onFocus: () => setActive(item.id),
          },
            h('strong', null, item.label),
            item.name in changed ? h('em', null, 'Neuloženo') : null,
            h('span', null, item.text))))),
      h('a', { className: 'pr__web', href: lang.home, target: '_blank', rel: 'noopener' }, 'Otevřít web')),
    h('div', { className: 'pr__page', ref: box },
      h('iframe', {
        ref: frame, src: `${lang.home}?nahled`, title: 'Náhled webu', tabIndex: -1, 'aria-hidden': true,
        onLoad: () => {
          const doc = frame.current?.contentDocument;
          if (!doc) return;
          const style = doc.createElement('style');
          style.textContent = 'html::-webkit-scrollbar { display: none; } html { scrollbar-width: none; }';
          doc.head.append(style);
          setMeta({ title: doc.title, text: doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? '' });
          scroll('instant');
        },
      }),
      current?.id === 'Settings' && h('div', { className: 'pr__google' }, h('small', null, 'Takhle to může vypadat v Googlu'), h('b', null, meta.title), h('p', null, meta.text)),
      current && h('button', { type: 'button', onClick: () => go(current.href) }, h('span', null, `Upravit: ${current.label}`))));
}
