// Editor přímo na stránce: ukazuje skutečný web i s neuloženými změnami a dá se do něj psát.
//
// Jak to teče:
//   1. Formulář Keystaticu pošle přes show() obsah otevřené sekce jako soubory (keystatic-patch.mjs).
//   2. Soubory jdou do src/pages/nahled.astro a do stránky v rámu se promítnou jen rozdíly.
//   3. Co člověk napíše do stránky, zapíše se do souborů a přes write() zpátky do formuláře.
// Ukládá se pořád formulářem. Když se psaní do stránky nenačte, formulář funguje dál.

import { attachDrag } from './drag';
import { icon } from './icons';
import { attachMenu, type Menu, type MenuItem } from './menu';
import { pack, Photo, put, Rich, sameFiles, unpack, type Files } from './model';
import { pageStyle } from './page-style';
import { cleanLink, toMarkdoc } from './rich';

type Snapshot = { files: Files; valid: boolean };
type Entry = Snapshot & {
  name: string;
  label: string;
  url: string;
  path: string;
  saved: Files | null;
  base: string[];
  tree?: string;
  status: { kind: string; error?: Error };
  write: (files: Files) => Snapshot;
  save: () => Promise<unknown>;
  reset: () => void;
  go: (name: string) => void;
  getDraft: (name: string) => Promise<Files | undefined>;
  setDraft: (name: string, files: Files, tree?: string) => Promise<unknown>;
  delDraft: (name: string) => Promise<unknown>;
};
type Section = Snapshot & { label: string; path: string; saved: Files | null; base: string[]; tree?: string; dirty: boolean };

const css = `
#nahled, #nahled-open { font-family: var(--kui-typography-font-family-base, system-ui, sans-serif); color: var(--ed-text); }
#nahled { position: fixed; z-index: 200000; inset: 0 0 0 auto; width: var(--nahled); display: flex; flex-direction: column; background: var(--ed-app); }
#nahled *, #nahled-open { box-sizing: border-box; }
#nahled[hidden], #nahled [hidden], #nahled-open[hidden] { display: none !important; }
#nahled header { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 8px 16px; min-height: 60px; padding: 8px 12px 8px 16px; }
#nahled .title { min-width: 0; }
#nahled h2 { margin: 0; font-size: 15px; line-height: 1.3; font-weight: 600; }
#nahled [role="status"] { margin: 0; font-size: 13px; line-height: 1.35; color: var(--ed-muted); }
#nahled[data-changed] [role="status"] { color: var(--ed-warn); }
#nahled [role="status"].is-error { color: var(--ed-bad); font-weight: 600; }
#nahled .views { display: flex; gap: 8px; }
#nahled .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
#nahled .actions button, #nahled-open { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 38px; padding: 0 13px; font: inherit; font-size: 14px; font-weight: 550; white-space: nowrap; color: var(--ed-text); background: transparent; border: 0; border-radius: 9px; cursor: pointer; }
#nahled .actions .square { width: 38px; padding: 0; }
#nahled .actions button:hover:enabled, #nahled .actions button[aria-pressed="true"] { background: var(--ed-raised); }
#nahled button:focus-visible, #nahled-open:focus-visible { outline: 2px solid var(--ed-link); outline-offset: 2px; }
#nahled .actions [data-save] { min-width: 92px; margin-left: 6px; font-weight: 600; color: #fff; background: var(--ed-accent); }
#nahled .actions [data-save]:hover:enabled { background: var(--ed-accent-on); }
#nahled .actions [data-save]:disabled { color: var(--ed-muted); background: var(--ed-well); cursor: default; }
#nahled .ed-switch button { display: grid; place-items: center; width: 44px; min-height: 32px; padding: 0; }
#nahled .google { margin: 0 12px 12px; padding: 16px 20px; background: #fff; color: #474747; font: 14px/1.5 Arial, sans-serif; border-radius: 12px; }
#nahled .google strong { display: block; margin-top: 6px; font-size: 20px; line-height: 1.3; font-weight: 400; color: #1a0dab; }
#nahled .google span { display: block; max-width: 48rem; }
#nahled .google [contenteditable] { outline: 1.5px solid transparent; outline-offset: 3px; }
#nahled .google [contenteditable]:hover { outline-color: #1f6fef; }
#nahled .google [contenteditable]:focus { outline: 2px solid #1f6fef; }
#nahled .google [contenteditable]:empty::before { content: attr(aria-label); opacity: 0.7; }
#nahled .stage { position: relative; flex: 1; min-height: 0; margin: 0 12px 12px; overflow: hidden; background: var(--ed-well); border-radius: 12px; }
#nahled iframe { position: absolute; top: 0; left: 50%; border: 0; background: #fff; transform-origin: 0 0; }
#nahled.is-saving iframe { pointer-events: none; opacity: 0.7; }
#nahled-open { position: fixed; font-family: var(--kui-typography-font-family-base, system-ui, sans-serif); z-index: 200000; right: 20px; bottom: 20px; height: 48px; padding: 0 20px; color: #fff; background: var(--ed-accent); box-shadow: 0 6px 20px rgb(0 0 0 / 0.3); }
@media (max-width: 700px) {
  #nahled header { grid-template-columns: minmax(0, 1fr) auto; }
  #nahled .title { grid-column: 1 / -1; }
  #nahled .stage { margin: 0; border-radius: 0; }
}
@media (min-width: 1100px) {
  html { --nahled: calc(100vw - 255px); }
  html.nahled-form { --nahled: calc((100vw - 255px) * 0.56); }
  html.nahled-form #nahled header { grid-template-columns: minmax(0, 1fr) auto; }
  html.nahled-form #nahled .title { grid-column: 1 / -1; }
  html.nahled-form #nahled .views { justify-self: start; }
  html.nahled-page #singleton-form { visibility: hidden; }
  html.has-nahled body > astro-island > .kui-theme,
  html.has-nahled .kui-theme div:has(> div > [role="dialog"]) { width: calc(100% - var(--nahled)); }
  /* Ukládá se jedním tlačítkem, tím nad stránkou. */
  html.has-nahled button[type="submit"][form="singleton-form"] { display: none; }
  /* Zahodit, zobrazit web i jazyk už jsou nad stránkou. */
  html.has-nahled main header [role="toolbar"] { display: none; }
  html.nahled-page body > astro-island > .kui-theme { width: 100%; }
  html.has-nahled .kui-theme div:has(> [role="dialog"]) { max-width: calc(100% - 32px); }
}
@media (max-width: 1099px) { html { --nahled: 100vw; } }
`;

// Seznam v každé sekci a jak se jmenuje jedna jeho položka (koho? co?).
const lists: Record<string, { list: string; item: string }> = {
  Hero: { list: 'Hero:facts', item: 'údaj' },
  Work: { list: 'Work:items', item: 'projekt' },
  References: { list: 'References:items', item: 'referenci' },
  Pricing: { list: 'Pricing:plans', item: 'balíček' },
  Faq: { list: 'Faq:items', item: 'otázku' },
};

const NOTES = 'nahled-zmeny'; // které sekce mají neuložené změny, i po obnovení stránky

// Nová položka má rovnou text, aby bylo vidět, co přepsat.
const fresh = (list: string, lang: string): Record<string, unknown> => {
  const t = (cs: string, en: string) => (lang === 'cs' ? cs : en);
  switch (list) {
    case 'Hero:facts': return { value: t('Nový údaj', 'New fact'), label: '' };
    case 'Work:items': return { title: t('Nový projekt', 'New project'), description: new Rich(), align: 'center', width: 520, offsetX: 0, offsetY: 0 };
    case 'References:items': return { quote: new Rich(), name: t('Jméno klienta', 'Client name'), role: '' };
    case 'Pricing:plans': return { name: t('Nový balíček', 'New package'), price: t('Na dotaz', 'On request'), text: new Rich() };
    default: return { question: t('Nová otázka', 'New question'), answer: new Rich() };
  }
};

/** Velké fotky z mobilu zmenší, aby se web načítal rychle. */
async function readPhoto(file: File): Promise<Photo> {
  const original = async () =>
    new Photo(new Uint8Array(await file.arrayBuffer()), (file.name.split('.').pop() || 'jpg').toLowerCase());
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size < 400_000) return original();
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.85));
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return original();
    return new Photo(new Uint8Array(await blob.arrayBuffer()), 'webp');
  } catch {
    return original();
  }
}

function install() {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  const pane = document.createElement('aside');
  pane.id = 'nahled';
  pane.hidden = true;
  pane.setAttribute('aria-label', 'Úprava stránky');
  // Stránka zůstane použitelná i při otevřeném okně s položkou.
  pane.setAttribute('data-react-aria-top-layer', 'true');
  pane.innerHTML = `
    <header>
      <div class="title"><h2></h2><p role="status"></p></div>
      <div class="views">
        <div class="ed-switch" role="group" aria-label="Jazyk webu">
          <button type="button" data-code="cs" title="Čeština" aria-label="Čeština">CZ</button><button type="button" data-code="en" title="Angličtina" aria-label="Angličtina">EN</button>
        </div>
        <div class="ed-switch" role="group" aria-label="Velikost stránky">
          <button type="button" data-size="desktop" title="Počítač" aria-label="Počítač">${icon('desktop')}</button><button type="button" data-size="mobile" title="Mobil" aria-label="Mobil">${icon('mobile')}</button>
        </div>
      </div>
      <div class="actions">
        <button type="button" data-undo class="square" title="Vrátit zpět" aria-label="Vrátit zpět" hidden>${icon('undo')}</button>
        <button type="button" data-discard hidden>Zahodit změny</button>
        <button type="button" data-form aria-pressed="false">${icon('settings')}<span>Další nastavení</span></button>
        <button type="button" data-save>Uložit</button>
        <button type="button" data-close>Zpět na formulář</button>
      </div>
    </header>
    <div class="google" hidden>Takhle to může vypadat v Googlu. Texty můžete přepsat:<strong contenteditable="true" role="textbox" aria-label="Titulek" data-meta="title"></strong><span contenteditable="true" role="textbox" aria-label="Popis" data-meta="description"></span></div>
    <div class="stage"><iframe title="Stránka webu"></iframe></div>
    <input type="file" accept="image/*" hidden>`;
  const opener = document.createElement('button');
  opener.id = 'nahled-open';
  opener.type = 'button';
  opener.hidden = true;
  opener.textContent = 'Zobrazit náhled';
  document.body.append(pane, opener);

  const find = <T extends HTMLElement>(selector: string) => pane.querySelector<T>(selector)!;
  const frame = find<HTMLIFrameElement>('iframe');
  const stage = find('.stage');
  const status = find('[role="status"]');
  const google = find('.google');
  const picker = find<HTMLInputElement>('input[type="file"]');
  const saveButton = find<HTMLButtonElement>('[data-save]');
  const discardButton = find<HTMLButtonElement>('[data-discard]');
  const undoButton = find<HTMLButtonElement>('[data-undo]');
  const wide = matchMedia('(min-width: 1100px)');

  let entry: Entry | null = null;
  let alive = false; // formulář otevřené sekce je připojený
  let form = false; // vedle stránky je vidět i formulář
  let open = wide.matches; // na úzké obrazovce je první formulář
  let size: 'desktop' | 'mobile' = 'desktop';
  let ready = false; // stránka v rámu je načtená
  let previous: Document | null = null; // naposledy promítnutá podoba stránky
  let timer = 0;
  let busy = false;
  let again = false;
  let saving = false;
  let version = 0; // kolikátá změna ze stránky už je ve formuláři
  let quietMove = ''; // sekce, na kterou se přešlo kliknutím ve stránce
  let showNext = ''; // přesunutá položka, ke které má stránka dojet
  let focusNext = ''; // místo, kam má po překreslení skočit kurzor
  let undo: { name: string; files: Files } | null = null;
  let message = '';
  let problem = false;

  const sections = new Map<string, Section>();
  const waiting = new Map<string, { edit: (data: any) => void; note: string }[]>(); // změny pro sekci, která se teprve otevírá

  // ---------- Velikost a zobrazení ----------

  const fit = () => {
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth) return;
    const width = size === 'mobile' ? 390 : Math.max(1100, clientWidth);
    const scale = Math.min(1, clientWidth / width);
    frame.style.width = `${width}px`;
    frame.style.height = `${clientHeight / scale}px`;
    frame.style.transform = `scale(${scale}) translateX(-50%)`;
    pane.querySelectorAll<HTMLElement>('[data-size]').forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.size === size))
    );
    placeBar();
  };

  const layout = () => {
    const theme = [...document.querySelectorAll('.kui-theme')].find((el) => el !== pane && el !== opener);
    if (theme) {
      const name = `${theme.className}${saving ? ' is-saving' : ''}`;
      if (pane.className !== name) pane.className = name;
      if (opener.className !== theme.className) opener.className = theme.className;
    }
    pane.hidden = !entry || !open;
    opener.hidden = !entry || open;
    const root = document.documentElement.classList;
    root.toggle('has-nahled', !pane.hidden && wide.matches);
    root.toggle('nahled-form', form);
    root.toggle('nahled-page', !pane.hidden && wide.matches && !form);
    find('[data-close]').hidden = wide.matches;
    find('[data-form]').hidden = saveButton.hidden = !wide.matches;
    find('[data-form]').setAttribute('aria-pressed', String(form));
    find('[data-form] span').textContent = form ? 'Skrýt nastavení' : 'Další nastavení';
    paint();
    fit();
  };

  /** Posuvník ve stránce ladí se světlým nebo tmavým editorem. */
  const paint = () => {
    const dark = pane.classList.contains('kui-scheme--dark') || (!pane.classList.contains('kui-scheme--light') && matchMedia('(prefers-color-scheme: dark)').matches);
    frame.contentDocument?.documentElement?.classList.toggle('ed-dark', dark);
  };

  /** Otevře stejnou část webu v druhém jazyce. */
  const speak = (code: string) => {
    if (!entry || saving || code === lang()) return;
    commit();
    entry.go(code + entry.name.slice(2));
  };

  const showForm = (value: boolean) => { form = value; layout(); };

  const toggle = (value: boolean) => {
    open = value;
    layout();
    if (value) { load(); if (ready) jump(); schedule(0); }
    (value ? find('[data-close]') : opener).focus();
  };

  find('[data-close]').addEventListener('click', () => toggle(false));
  opener.addEventListener('click', () => toggle(true));
  find('[data-form]').addEventListener('click', () => showForm(!form));
  pane.querySelectorAll<HTMLElement>('[data-size]').forEach((button) =>
    button.addEventListener('click', () => { size = button.dataset.size as typeof size; fit(); jump(); })
  );
  pane.querySelectorAll<HTMLElement>('[data-code]').forEach((button) =>
    button.addEventListener('click', () => speak(button.dataset.code!))
  );
  new ResizeObserver(fit).observe(stage);
  wide.addEventListener('change', () => {
    open = wide.matches;
    previous = null;
    layout();
    if (entry) report();
    if (open) { load(); schedule(0); }
  });
  // Přepnutí světlého a tmavého vzhledu editoru.
  new MutationObserver(() => { if (entry) layout(); }).observe(document.documentElement, {
    subtree: true, attributes: true, attributeFilter: ['class'],
  });

  // ---------- Co je neuložené ----------

  const lang = () => entry!.name.slice(0, 2);
  const dirty = () => [...sections].filter(([, section]) => section.dirty);

  /** Název sekce. Jazyk se připíše, jen když je to ten druhý, než je právě otevřený. */
  const title = (name: string) => {
    const label = sections.get(name)?.label ?? '';
    return name.slice(0, 2) === lang() ? label : `${label} (${name.startsWith('cs') ? 'česky' : 'anglicky'})`;
  };

  const report = () => {
    const changed = dirty();
    find('h2').textContent = entry?.label ?? '';
    pane.querySelectorAll<HTMLElement>('[data-code]').forEach((button) =>
      button.setAttribute('aria-pressed', String(entry?.name.startsWith(button.dataset.code!)))
    );
    pane.toggleAttribute('data-changed', changed.length > 0);
    status.classList.toggle('is-error', problem);
    status.textContent = saving
      ? 'Ukládám…'
      : message || (changed.length
        ? `Neuloženo: ${changed.map(([name]) => title(name)).join(', ')}`
        : wide.matches
          ? 'Klikněte na text a pište. Pravým tlačítkem přidáte, přesunete nebo smažete.'
          : 'Takhle bude stránka vypadat. Upravíte ji ve formuláři.');
    saveButton.disabled = saving || !changed.length;
    discardButton.hidden = saving || !changed.length;
    undoButton.hidden = saving || !undo;
    localStorage.setItem(NOTES, JSON.stringify(
      Object.fromEntries(changed.map(([name, { label, path, base, tree, valid }]) => [name, { label, path, base, tree, valid }]))
    ));
  };

  const say = (text = '', bad = false) => { message = text; problem = bad; report(); };

  /** Po obnovení stránky vrátí rozepsané změny i v sekcích, které zrovna nejsou otevřené. */
  const recall = async () => {
    let notes: Record<string, Omit<Section, 'files' | 'saved' | 'dirty'>> = {};
    try { notes = JSON.parse(localStorage.getItem(NOTES) ?? '{}'); } catch { /* poškozený záznam se přeskočí */ }
    for (const [name, note] of Object.entries(notes)) {
      const files = await entry!.getDraft(name).catch(() => undefined);
      if (files && !sections.has(name)) sections.set(name, { ...note, files, saved: null, dirty: true });
    }
  };

  // ---------- Zápis ze stránky do formuláře ----------

  const update = (snapshot: Snapshot) => {
    const section = sections.get(entry!.name)!;
    Object.assign(section, snapshot, { dirty: !section.saved || !sameFiles(section.saved, snapshot.files) });
  };

  /** Změní obsah sekce. Když není otevřená, nejdřív se otevře. */
  const change = (name: string, edit: (data: any) => void, note = '') => {
    if (saving) return;
    if (entry?.name !== name || !alive) {
      waiting.set(name, [...(waiting.get(name) ?? []), { edit, note }]);
      visit(name);
      return;
    }
    const section = sections.get(name)!;
    const data = unpack(section.files, section.path);
    edit(data);
    try {
      update(entry.write(pack(data, section.path)));
      version++;
      say(note);
    } catch (error) {
      console.warn(error);
      say('Změnu se nepodařilo zapsat. Zkuste ji v části Další nastavení.', true);
    }
    schedule();
  };

  let visiting = '';
  const visit = (name: string) => {
    if (!entry || saving || visiting === name || (entry.name === name && alive)) return;
    visiting = quietMove = name;
    if (entry.name !== name) entry.go(name);
  };

  // ---------- Stránka v rámu ----------

  const page = () => frame.contentDocument!;
  const home = () => entry!.url.split('#')[0];

  const jump = () => {
    const anchor = entry?.url.split('#')[1];
    if (!frame.contentDocument?.body) return;
    page().documentElement.style.scrollBehavior = 'auto';
    if (anchor) page().getElementById(anchor)?.scrollIntoView();
    else frame.contentWindow!.scrollTo(0, 0);
  };

  const load = () => {
    if (!entry || !open) return;
    const src = `${home()}?nahled`;
    if (frame.getAttribute('src') === src) return;
    ready = false;
    previous = null;
    editing = null;
    touched.clear();
    frame.src = src;
  };

  // ---------- Psaní ----------

  let editing: HTMLElement | null = null;
  let writeTimer = 0;
  // Texty přepsané ve stránce a verze, od které je má i formulář.
  const touched = new Map<HTMLElement, number>();
  let typed = false;

  const place = (el: HTMLElement) => {
    const [section, path] = el.dataset.edit!.split(':');
    return { name: lang() + section, path };
  };

  const read = (el: HTMLElement) => {
    if (el.dataset.kind === 'rich') return new Rich(toMarkdoc(el));
    const text = el.innerText.replace(/\u200b/g, '');
    return el.dataset.kind === 'lines'
      ? text.split('\n').map((line) => line.trim()).filter(Boolean).join('\n')
      : text.replace(/\s+/g, ' ').trim();
  };

  /** Zapíše rozepsaný text do formuláře. */
  const commit = () => {
    clearTimeout(writeTimer);
    if (!editing || !typed) return;
    typed = false;
    const el = editing;
    const { name, path } = place(el);
    const value = read(el);
    touched.set(el, Infinity);
    change(name, (data) => {
      put(data, path, value);
      touched.set(el, version + 1);
    });
  };

  const selection = () => page().getSelection()!;

  // Lišta nad delším textem.
  let bar: HTMLElement | null = null;
  let range: Range | null = null;

  const placeBar = () => {
    if (!bar) return;
    bar.hidden = editing?.dataset.kind !== 'rich';
    if (bar.hidden) return;
    // Drží se označeného textu, bez označení celého odstavce.
    const chosen = selection();
    const marked = chosen.rangeCount && !chosen.isCollapsed && editing!.contains(chosen.anchorNode) ? chosen.getRangeAt(0).getBoundingClientRect() : null;
    const box = marked?.width ? marked : editing!.getBoundingClientRect();
    const left = marked?.width ? box.left + box.width / 2 - bar.offsetWidth / 2 : box.left - 6;
    const view = frame.contentWindow!;
    const width = page().documentElement.clientWidth;
    bar.style.left = `${Math.max(8, Math.min(left, width - bar.offsetWidth - 8)) + view.scrollX}px`;
    // Nad textem, a když tam není místo, pod ním.
    const above = box.top - bar.offsetHeight - 12;
    bar.style.top = `${(above > 8 ? above : box.bottom + 12) + view.scrollY}px`;
    bar.querySelector<HTMLElement>('[data-cmd="bold"]')!.hidden = editing!.hasAttribute('data-nobold');
    bar.querySelectorAll<HTMLElement>('[data-cmd]').forEach((button) => {
      if (button.dataset.cmd === 'link') button.setAttribute('aria-pressed', String(Boolean(currentLink())));
      else button.setAttribute('aria-pressed', String(page().queryCommandState(button.dataset.cmd!)));
    });
  };

  const currentLink = () => {
    const node = selection().anchorNode;
    const el = node?.nodeType === Node.ELEMENT_NODE ? (node as Element) : node?.parentElement;
    const link = el?.closest('a');
    return link && editing?.contains(link) && link !== editing ? link : null;
  };

  /** Označený text zůstane vidět, i když se zrovna píše adresa odkazu. */
  const mark = (text: Range | null) => {
    const view = frame.contentWindow as any;
    if (!view?.Highlight) return;
    if (text) view.CSS.highlights.set('ed-text', new view.Highlight(text));
    else view.CSS.highlights.delete('ed-text');
  };

  const linkForm = (show: boolean) => {
    const box = bar!.querySelector('form')!;
    const input = box.querySelector('input')!;
    box.hidden = !show;
    bar!.querySelector<HTMLElement>('.ed-cmds')!.hidden = show;
    if (!show) mark(null);
    if (show) {
      const link = currentLink();
      if (link) selection().selectAllChildren(link);
      range = selection().rangeCount ? selection().getRangeAt(0).cloneRange() : null;
      mark(range);
      input.value = link?.getAttribute('href') ?? '';
      input.removeAttribute('aria-invalid');
      box.querySelector<HTMLElement>('[data-unlink]')!.hidden = !link;
      placeBar();
      input.focus();
      input.select();
    } else {
      editing?.focus({ preventScroll: true });
      if (range) { selection().removeAllRanges(); selection().addRange(range); }
      placeBar();
    }
  };

  /** Prohlížeč po zapnutí seznamu skočí kurzorem na začátek řádku, tohle ho vrátí. */
  const keepCaret = () => {
    const { anchorNode, anchorOffset, isCollapsed } = selection();
    if (!editing || !isCollapsed || anchorNode?.nodeType !== Node.TEXT_NODE || !anchorOffset) return () => {};
    const el = editing;
    const before = page().createRange();
    before.setStart(el, 0);
    before.setEnd(anchorNode, anchorOffset);
    let left = before.toString().length;
    return () => {
      const texts = page().createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const length = texts.currentNode.nodeValue!.length;
        if (left <= length) { selection().collapse(texts.currentNode, left); return; }
        left -= length;
      }
    };
  };

  const command = (name: string, value?: string) => {
    const restore = name.endsWith('List') ? keepCaret() : null;
    page().execCommand(name, false, value);
    restore?.();
    typed = true;
    if (editing && !editing.textContent) editing.replaceChildren();
    commit();
    placeBar();
  };

  const buildBar = () => {
    bar = page().createElement('div');
    bar.className = 'ed-bar';
    bar.hidden = true;
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Úprava textu');
    const key = (cmd: string, name: Parameters<typeof icon>[0], label: string) =>
      `<button type="button" data-cmd="${cmd}" title="${label}" aria-label="${label}">${icon(name)}</button>`;
    bar.innerHTML = `<div class="ed-cmds">${key('bold', 'bold', 'Tučně (Ctrl+B)')}${key('italic', 'italic', 'Kurzíva (Ctrl+I)')}${key('link', 'link', 'Odkaz (Ctrl+K)')}<i></i>${key('insertUnorderedList', 'bullets', 'Odrážky')}${key('insertOrderedList', 'numbers', 'Číslování')}</div>
      <form hidden><input type="text" inputmode="url" aria-label="Adresa odkazu" placeholder="Adresa, třeba www.firma.cz"><button type="submit">Vložit</button><button type="button" data-unlink title="Zrušit odkaz" aria-label="Zrušit odkaz">${icon('unlink')}</button><button type="button" data-back title="Zavřít" aria-label="Zavřít">${icon('close')}</button></form>`;
    // Kliknutí na lištu nesmí zrušit označený text.
    bar.addEventListener('mousedown', (event) => { if ((event.target as Element).tagName !== 'INPUT') event.preventDefault(); });
    bar.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLElement>('button');
      if (!button) return;
      if (button.dataset.cmd === 'link') linkForm(true);
      else if (button.dataset.cmd) command(button.dataset.cmd);
      else if (button.hasAttribute('data-back')) linkForm(false);
      else if (button.hasAttribute('data-unlink')) { linkForm(false); command('unlink'); }
    });
    const box = bar.querySelector('form')!;
    box.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = box.querySelector('input')!;
      const href = cleanLink(input.value);
      if (!href) { input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
      linkForm(false);
      if (selection().isCollapsed) {
        const link = page().createElement('a');
        link.href = href;
        link.textContent = href.replace(/^(https?:\/\/|mailto:|tel:)/, '');
        command('insertHTML', link.outerHTML);
      } else command('createLink', href);
    });
    box.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); linkForm(false); }
    });
    // Lišta je mimo <body>, aby ji překreslování stránky nesmazalo.
    page().documentElement.append(bar);
  };

  // ---------- Tlačítka ve stránce ----------

  const remember = (name: string) => {
    const section = sections.get(name);
    undo = section && entry?.name === name ? { name, files: section.files } : null;
  };

  const act = ({ do: action, list = '', path = '', i }: { do?: string; list?: string; path?: string; i?: string }) => {
    const [section, key] = (list || path).split(':');
    const name = lang() + section;
    // Rozepsaný text se nejdřív zapíše a opustí, aby se dal po přesunu překreslit.
    commit();
    editing?.blur();
    if (action === 'photo') {
      picker.value = '';
      picker.onchange = async () => {
        const file = picker.files?.[0];
        if (!file) return;
        const photo = await readPhoto(file);
        change(name, (data) => { remember(name); put(data, key, photo); }, 'Fotka je vyměněná. Popis pro nevidomé upravíte v části Další nastavení.');
      };
      picker.click();
      return;
    }
    const index = Number(i ?? 0);
    change(name, (data) => {
      remember(name);
      if (action === 'home') { Object.assign(data.items[index], { offsetX: 0, offsetY: 0 }); return; }
      if (action === 'no-photo') { put(data, key, undefined); return; }
      const items: unknown[] = (data[key] ??= []);
      if (action === 'add') {
        // Z nabídky u položky se přidá hned za ni, jinak na konec.
        const at = i === undefined ? items.length : index + 1;
        items.splice(at, 0, fresh(list, lang()));
        const first = { facts: 'value', plans: 'name' }[key] ?? { Work: 'title', References: 'quote', Faq: 'question' }[section];
        focusNext = `${list}.${at}.${first}`;
      } else if (action === 'remove') items.splice(index, 1);
    }, action === 'remove' ? 'Smazáno. Zpět to vrátíte šipkou nahoře.' : '');
  };

  // Tažení ve stránce: fotky volně, položky seznamu mezi sebou.
  let drag: ReturnType<typeof attachDrag> | null = null;
  const dragTools = {
    place: (index: number, value: object) => {
      const name = `${lang()}Work`;
      change(name, (data) => { remember(name); Object.assign(data.items[index], value); });
    },
    move: (list: string, from: number, to: number) => {
      commit();
      const [section, key] = list.split(':');
      const name = lang() + section;
      change(name, (data) => { remember(name); data[key].splice(to, 0, ...data[key].splice(from, 1)); });
    },
  };

  /** Začne psát do textu, kurzor bude na jeho konci. */
  const write = (el: HTMLElement) => {
    frame.focus();
    el.focus({ preventScroll: true });
    selection().selectAllChildren(el);
    selection().collapseToEnd();
  };

  /** Co nabídne pravé tlačítko v místě, kam se kliklo. */
  const describe = (target: Element): Menu | null => {
    const text = editable(target);
    const area = target.closest('[data-section]');
    const section = text?.dataset.edit!.split(':')[0] ?? area?.getAttribute('data-section');
    if (!section || saving) return null;
    const found = lists[section];
    const tools = target.closest('.fact, .plan, .quote, .ed-item, .work__item')?.querySelector<HTMLElement>(':scope > .ed-tools');
    const block = tools?.parentElement ?? target.closest('.demo') ?? text ?? area!;
    const more = tools?.querySelector<HTMLElement>('[data-menu]');
    const photo = tools || block.matches('.demo') ? block.querySelector<HTMLElement>('.ed-photo') : null;
    const first = text ?? (target.closest('.demo, .work__media') ? null : block.querySelector<HTMLElement>('[data-edit]'));

    const edits: MenuItem[] = [];
    if (first) edits.push({ label: 'Upravit text', icon: 'pencil', run: () => write(first) });
    if (photo) {
      const { path, i, custom, moved } = photo.dataset;
      edits.push({ label: 'Vyměnit fotku', icon: 'photo', run: () => act({ do: 'photo', path }) });
      if (moved !== undefined) edits.push({ label: 'Vrátit fotku na místo', icon: 'home', run: () => act({ do: 'home', path, i }) });
      if (custom !== undefined) edits.push({ label: 'Odebrat fotku', icon: 'close', run: () => act({ do: 'no-photo', path }) });
    }
    const order: MenuItem[] = [];
    const danger: MenuItem[] = [];
    if (found && !block.matches('.demo')) {
      order.push({ label: `Přidat ${found.item}`, icon: 'plus', run: () => act({ do: 'add', list: found.list, i: more?.dataset.i }) });
      if (more) {
        const i = Number(more.dataset.i);
        const row = more.hasAttribute('data-row');
        const move = (to: number) => { dragTools.move(found.list, i, to); showNext = `[data-menu][data-list="${found.list}"][data-i="${to}"]`; };
        if (i > 0) order.push({ label: row ? 'Posunout doleva' : 'Posunout výš', icon: row ? 'left' : 'up', run: () => move(i - 1) });
        if (i < Number(more.dataset.count) - 1) order.push({ label: row ? 'Posunout doprava' : 'Posunout níž', icon: row ? 'right' : 'down', run: () => move(i + 1) });
        danger.push({ label: `Smazat ${found.item}`, icon: 'trash', danger: true, run: () => act({ do: 'remove', list: found.list, i: String(i) }) });
      }
    }
    const settings: MenuItem = { label: 'Další nastavení', icon: 'settings', run: () => { visit(lang() + section); showForm(true); } };
    return { block, groups: [edits, order, [settings], danger] };
  };

  undoButton.addEventListener('click', () => {
    if (!undo) return;
    const { name, files } = undo;
    change(name, (data) => {
      for (const key of Object.keys(data)) delete data[key];
      Object.assign(data, unpack(files, sections.get(name)!.path));
    });
    undo = null;
    report();
  });

  // ---------- Události ve stránce ----------

  const editable = (target: EventTarget | null) =>
    (target as Element | null)?.closest?.<HTMLElement>('[data-edit]') ?? null;

  const plainPaste = (el: HTMLElement, text: string) => {
    const clean = text.replace(/\r/g, '').trim();
    const value = el.dataset.kind === 'text' ? clean.replace(/\s+/g, ' ') : clean.replace(/\n{2,}/g, '\n');
    page().execCommand('insertText', false, value);
  };

  const listen = () => {
    const doc = page();
    const sheet = doc.createElement('style');
    sheet.textContent = pageStyle;
    doc.head.append(sheet);
    doc.execCommand('defaultParagraphSeparator', false, 'p');
    doc.execCommand('styleWithCSS', false, 'false');
    buildBar();
    drag = attachDrag(doc, dragTools);
    attachMenu(doc, describe, (target) => Boolean(editing?.contains(target)) || Boolean(bar?.contains(target)));
    paint();

    doc.addEventListener('click', (event) => {
      const target = event.target as Element;
      const button = target.closest?.<HTMLElement>('[data-do]');
      if (button) { event.preventDefault(); act(button.dataset); return; }
      const link = target.closest?.('a');
      // Přepínač jazyka otevře stejnou sekci v druhém jazyce.
      const code = link?.closest('.lang') && link.getAttribute('hreflang');
      if (code && entry && wide.matches) {
        event.preventDefault();
        speak(code);
        return;
      }
      if (editable(target) || target.closest?.('summary')) event.preventDefault();
      // Odkazy by ze stránky odešly jinam, fungují jen ty v rámci stránky.
      else if (link && !link.getAttribute('href')?.startsWith('#')) event.preventDefault();
    });

    doc.addEventListener('focusin', (event) => {
      const el = editable(event.target);
      if (!el || el === editing) return;
      editing = el;
      typed = false;
      visit(place(el).name);
      placeBar();
    });
    doc.addEventListener('focusout', (event) => {
      if (!editing || bar?.contains(event.relatedTarget as Node)) return;
      if (bar?.contains(event.target as Node) && editing.contains(event.relatedTarget as Node)) return;
      if (event.relatedTarget === editing) return;
      commit();
      editing = null;
      mark(null);
      const box = bar?.querySelector('form');
      if (box && !box.hidden) { box.hidden = true; bar!.querySelector<HTMLElement>('.ed-cmds')!.hidden = false; }
      placeBar();
      schedule();
    });

    doc.addEventListener('beforeinput', (event) => {
      const el = editable(event.target);
      if (!el) return;
      const { inputType } = event;
      const { kind } = el.dataset;
      const allowed = kind === 'rich' && (inputType === 'formatItalic' || (inputType === 'formatBold' && !el.hasAttribute('data-nobold')));
      if (saving || inputType === 'insertFromDrop' || (inputType.startsWith('format') && !allowed)) event.preventDefault();
      if (kind !== 'rich' && inputType === 'insertParagraph') {
        event.preventDefault();
        if (kind === 'lines') doc.execCommand('insertLineBreak');
        else el.blur();
      } else if (kind === 'text' && inputType === 'insertLineBreak') event.preventDefault();
    });
    doc.addEventListener('paste', (event) => {
      const el = editable(event.target);
      if (!el) return;
      event.preventDefault();
      plainPaste(el, event.clipboardData?.getData('text/plain') ?? '');
    });
    doc.addEventListener('input', (event) => {
      const el = editable(event.target);
      if (!el) return;
      if (el !== editing) { editing = el; visit(place(el).name); }
      // Prohlížeč po smazání nechává prázdný řádek, ten by schoval nápovědu.
      if (!el.textContent && !el.querySelector('li, p')) el.replaceChildren();
      typed = true;
      touched.set(el, Infinity);
      clearTimeout(writeTimer);
      writeTimer = window.setTimeout(commit, 250);
      placeBar();
    });
    doc.addEventListener('selectionchange', () => { if (editing && bar && !bar.hidden) placeBar(); });
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && editing) editing.blur();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && editing?.dataset.kind === 'rich') {
        event.preventDefault();
        linkForm(true);
      }
      // Mezera a Enter by v otázce rozbalovaly odpověď.
      if (event.key === ' ' && editing?.closest('summary')) {
        event.preventDefault();
        doc.execCommand('insertText', false, ' ');
      }
      shortcut(event);
    });
    doc.addEventListener('keyup', (event) => { if (event.key === ' ' && editing?.closest('summary')) event.preventDefault(); });
  };

  frame.addEventListener('load', () => {
    if (!frame.contentDocument || !frame.getAttribute('src')) return;
    ready = true;
    previous = null;
    listen();
    jump();
    schedule(0);
  });

  // Titulek a popis pro Google se píšou přímo do ukázky nad stránkou.
  google.querySelectorAll<HTMLElement>('[data-meta]').forEach((el) => {
    const text = () => el.innerText.replace(/\s+/g, ' ').trim();
    let wait = 0;
    const write = () => {
      clearTimeout(wait);
      if (!wait) return;
      wait = 0;
      const value = text();
      change(`${lang()}Settings`, (data) => put(data, `meta.${el.dataset.meta}`, value));
    };
    el.addEventListener('input', () => {
      if (!el.textContent) el.replaceChildren();
      clearTimeout(wait);
      wait = window.setTimeout(write, 250);
    });
    el.addEventListener('blur', write);
    el.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); el.blur(); } });
    el.addEventListener('paste', (event) => {
      event.preventDefault();
      document.execCommand('insertText', false, (event.clipboardData?.getData('text/plain') ?? '').replace(/\s+/g, ' '));
    });
  });

  // ---------- Promítnutí změn ----------

  const attributes = (live: Element, before: Element | null, next: Element) => {
    for (const { name, value } of [...next.attributes]) {
      if (before ? before.getAttribute(name) !== value : live.getAttribute(name) !== value) live.setAttribute(name, value);
    }
    for (const { name } of [...(before ?? live).attributes]) if (!next.hasAttribute(name)) live.removeAttribute(name);
  };

  /** Upraví jen to, co se od minula změnilo, takže stránka nebliká a zůstane na místě. */
  const patch = (live: Node, before: Node | null, next: Node, changed: Node[]) => {
    if (before?.isEqualNode(next) || next.nodeName === 'SCRIPT') return;
    if (live.nodeType !== Node.ELEMENT_NODE) {
      if (live.nodeValue !== next.nodeValue) {
        live.nodeValue = next.nodeValue;
        if (live.parentNode) changed.push(live.parentNode);
      }
      return;
    }
    const element = live as HTMLElement;
    // Rozepsaný text se nepřekresluje pod rukama, srovná ho až settle().
    if (touched.has(element) || (element === editing && !typed && element.innerHTML === (next as Element).innerHTML)) return;
    const old = element.cloneNode() as Element;
    attributes(element, before as Element | null, next as Element);
    if (!old.isEqualNode(element.cloneNode())) changed.push(element);

    const olds = before ? [...before.childNodes] : [];
    const oldOf = (child: Node, i: number) => {
      const id = (child as Element).id;
      const match = id ? olds.find((item) => (item as Element).id === id) : olds[i];
      return match?.nodeName === child.nodeName && (match as Element).id === (child as Element).id ? match : null;
    };
    [...next.childNodes].forEach((child, i) => {
      const id = (child as Element).id;
      const spot = live.childNodes[i] ?? null;
      const match = id ? [...live.childNodes].find((item) => (item as Element).id === id) : spot;
      if (match && match.nodeName === child.nodeName && ((match as Element).id || '') === (id || '')) {
        if (match !== spot) live.insertBefore(match, spot);
        patch(match, oldOf(child, i), child, changed);
      } else {
        const added = live.ownerDocument!.importNode(child, true);
        live.insertBefore(added, spot);
        changed.push(added);
      }
    });
    while (live.childNodes.length > next.childNodes.length) {
      live.lastChild!.remove();
      changed.push(live);
    }
  };

  /** Dopsané texty srovná s tím, co má formulář. */
  const settle = (next: Document, seen: number) => {
    for (const [el, since] of touched) {
      if (!el.isConnected) { touched.delete(el); continue; }
      if (el === editing || seen < since) continue;
      const canonical = next.querySelector<HTMLElement>(`[data-edit="${CSS.escape(el.dataset.edit!)}"]`);
      if (canonical && canonical.innerHTML !== el.innerHTML) {
        el.replaceChildren(...[...canonical.childNodes].map((node) => page().importNode(node, true)));
      }
      if (canonical) attributes(el, null, canonical);
      touched.delete(el);
    }
  };

  /** Když je změna mimo výřez, stránka k ní dojede. */
  const reveal = (changed: Node[]) => {
    const target = changed.map((node) => (node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement)).find(Boolean);
    if (!target?.isConnected) return;
    const box = target.getBoundingClientRect();
    const height = frame.contentWindow!.innerHeight;
    if (box.bottom < 60 || box.top > height - 60) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  // Fotky z formuláře se ukážou přímo z paměti prohlížeče, i když ještě nejsou uložené.
  const photos = new WeakMap<Uint8Array, string>();
  const photoUrl = (contents: Uint8Array) => {
    if (!photos.has(contents)) photos.set(contents, URL.createObjectURL(new Blob([contents as BlobPart])));
    return photos.get(contents)!;
  };

  const refresh = async () => {
    if (!entry || !open || !ready) return;
    if (busy) { again = true; return; }
    busy = true;
    const current = entry;
    const seen = version;
    try {
      const texts: Record<string, Record<string, string>> = {};
      const images = new Map<string, string>();
      for (const [name, { files }] of sections) {
        if (name.slice(0, 2) !== lang()) continue;
        const section: Record<string, string> = (texts[name.slice(2)] = {});
        for (const [path, contents] of files) {
          if (/\.(json|mdoc)$/.test(path)) section[path] = new TextDecoder().decode(contents);
          else images.set(path.replace(/^public/, ''), photoUrl(contents));
        }
      }
      const response = await fetch('/nahled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: lang(), sections: texts, edit: wide.matches }),
      });
      if (!response.ok) throw new Error(`Stránka: ${response.status}`);
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (!entry || entry.name.slice(0, 2) !== current.name.slice(0, 2) || !ready) return;
      // Pod rukou se stránka nepřekresluje, počká se na puštění.
      if (drag?.busy()) { schedule(300); return; }
      next.querySelectorAll('img').forEach((img) => {
        const url = images.get(decodeURI(img.getAttribute('src') ?? ''));
        if (url) img.setAttribute('src', url);
      });
      const changed: Node[] = [];
      const first = !previous;
      patch(page().body, previous?.body ?? null, next.body, changed);
      settle(next, seen);
      previous = next;
      const inPage = document.activeElement === frame;
      if (first && !inPage) jump();
      else if (!inPage && !first && (form || !wide.matches)) reveal(changed);
      const shown = showNext && page().querySelector(showNext)?.closest('.ed-tools')?.parentElement;
      if (shown) { showNext = ''; shown.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      const target = focusNext && page().querySelector<HTMLElement>(`[data-edit="${CSS.escape(focusNext)}"]`);
      if (target) {
        focusNext = '';
        target.scrollIntoView({ block: 'center' });
        frame.focus();
        target.focus({ preventScroll: true });
        if (target.textContent) selection().selectAllChildren(target);
      }
      google.hidden = !current.name.endsWith('Settings');
      const meta = { title: next.title, description: next.querySelector('meta[name="description"]')?.getAttribute('content') ?? '' };
      google.querySelectorAll<HTMLElement>('[data-meta]').forEach((el) => {
        const text = meta[el.dataset.meta as keyof typeof meta];
        if (el !== document.activeElement && el.textContent !== text) el.textContent = text;
      });
      placeBar();
    } catch (error) {
      console.warn(error);
      say('Stránka se teď neobnovila. Upravovat můžete dál ve formuláři.', true);
      if (wide.matches) showForm(true);
    } finally {
      busy = false;
      if (again) { again = false; schedule(0); }
    }
  };

  const schedule = (delay = 120) => {
    clearTimeout(timer);
    timer = window.setTimeout(refresh, delay);
  };

  // ---------- Ukládání ----------

  let sent = new Map<string, Files>(); // co odešlo s posledním uložením
  let lastStatus: Entry['status'] | null = null;

  const setSaving = (value: boolean) => { saving = value; layout(); report(); };

  const save = () => {
    if (!entry || saving) return;
    (page().activeElement as HTMLElement | null)?.blur?.();
    commit();
    if (!alive || waiting.size) { window.setTimeout(save, 150); return; }
    const changed = dirty();
    if (!changed.length) return;
    const wrong = changed.find(([, section]) => !section.valid);
    if (wrong) {
      say(`V části ${title(wrong[0])} chybí povinný údaj nebo je v ní chyba. Opravte ji prosím ve formuláři.`, true);
      showForm(true);
      if (wrong[0] !== entry.name) entry.go(wrong[0]);
      // Formulář sám označí pole, která je potřeba doplnit.
      window.setTimeout(() => document.querySelector<HTMLFormElement>('#singleton-form')?.requestSubmit(), wrong[0] === entry.name ? 0 : 900);
      return;
    }
    undo = null;
    say();
    setSaving(true);
    // Krátké počkání, než si formulář převezme poslední změnu.
    window.setTimeout(() => { sent = new Map(); void entry?.save(); }, 60);
  };

  const saved = () => {
    const done = [entry!.name, ...sent.keys()];
    for (const name of done) {
      const section = sections.get(name);
      if (!section) continue;
      section.saved = sent.get(name) ?? section.files;
      section.dirty = !sameFiles(section.saved, section.files);
      // Než si formulář načte uloženou verzi, platí tahle.
      justSaved.set(name, { tree: section.tree, files: section.saved });
      if (!section.dirty && name !== entry!.name) void entry!.delDraft(name);
    }
    say('Uloženo. Na webu se to objeví zhruba do dvou minut.');
  };
  const justSaved = new Map<string, { tree?: string; files: Files }>();

  saveButton.addEventListener('click', save);
  const shortcut = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && entry && wide.matches) {
      event.preventDefault();
      save();
    }
  };
  document.addEventListener('keydown', shortcut);

  let sure = 0;
  const calm = () => { clearTimeout(sure); sure = 0; discardButton.textContent = 'Zahodit změny'; };
  discardButton.addEventListener('click', () => {
    if (!entry || !alive) return;
    if (!sure) {
      discardButton.textContent = 'Opravdu zahodit vše?';
      sure = window.setTimeout(calm, 5000);
      return;
    }
    calm();
    clearTimeout(writeTimer);
    typed = false;
    undo = null;
    for (const [name] of dirty()) {
      if (name === entry.name) continue;
      sections.delete(name);
      void entry.delDraft(name);
    }
    version++;
    for (const el of touched.keys()) touched.set(el, version);
    entry.reset();
    say('Neuložené změny jsou zahozené.');
    schedule();
  });

  // ---------- Napojení na formulář ----------

  /** Rozepsaná sekce se při odchodu odloží, aby se k ní šlo vrátit. */
  const stash = () => {
    const section = entry && sections.get(entry.name);
    if (section?.dirty) void entry!.setDraft(entry!.name, section.files, section.tree);
  };

  let savedTree: string | undefined | null = null; // čeká se na načtení uložené verze
  const settled = () => {
    if (savedTree === null) return;
    savedTree = null;
    setSaving(false);
  };

  let leaving = 0;
  let recalled = false;
  return {
    show(next: Entry) {
      clearTimeout(leaving);
      const before = entry;
      const moved = before?.name !== next.name;
      const mounted = moved || !alive;
      if (moved && alive) stash();
      if (moved && !problem) message = '';
      entry = next;
      alive = true;

      const kept = justSaved.get(next.name);
      if (kept && kept.tree !== next.tree) justSaved.delete(next.name);
      const base = justSaved.get(next.name)?.files ?? next.saved;
      const { label, path, base: paths, tree } = next;
      let { files, valid } = next;
      // Formulář se při otevření sekce může načíst víckrát. Rozepsané změny do něj pokaždé vrátíme.
      const known = sections.get(next.name);
      if (mounted && known?.dirty && known.tree === tree && !sameFiles(known.files, files)) {
        try { ({ files, valid } = next.write(known.files)); } catch (error) { console.warn(error); }
      }
      sections.set(next.name, { label, path, files, valid, base: paths, tree, saved: base, dirty: !base || !sameFiles(base, files) });
      if (visiting === next.name) visiting = '';

      if (next.status !== lastStatus) {
        const { kind, error } = next.status;
        lastStatus = next.status;
        if (kind === 'updated') {
          saved();
          // Formulář si teď načte uloženou verzi. Do té chvíle se nepíše, aby se nic neztratilo.
          savedTree = next.tree;
          window.setTimeout(settled, 4000);
        }
        else if (kind === 'loading') setSaving(true);
        else if (kind !== 'idle') {
          setSaving(false);
          if (error) say(`Uložení se nepovedlo. ${error.message}`, true);
          else showForm(true); // Keystatic se na něco ptá v okně nad formulářem
        } else if (saving && savedTree === null) setSaving(false);
      }

      if (savedTree !== null && savedTree !== next.tree) settled();

      const queue = waiting.get(next.name);
      waiting.delete(next.name);
      queue?.forEach(({ edit, note }) => change(next.name, edit, note));

      if (!recalled) {
        recalled = true;
        void recall().then(() => { report(); schedule(0); });
      }
      if (moved) {
        if (before?.name.slice(0, 2) !== next.name.slice(0, 2)) { previous = null; undo = null; }
        layout();
        load();
        if (ready && quietMove !== next.name) jump();
        quietMove = '';
      }
      report();
      schedule(moved ? 0 : 120);
    },
    hide() {
      stash();
      alive = false;
      // Při přechodu do jiné sekce zůstane stránka vidět, schová se až mimo sekce webu.
      const check = () => {
        if (/\/singleton\/[^/]+\/?$/.test(location.pathname)) leaving = window.setTimeout(check, 300);
        else { entry = null; visiting = ''; layout(); }
      };
      clearTimeout(leaving);
      leaving = window.setTimeout(check, 50);
    },
    /** Další rozepsané sekce, které se mají uložit spolu s tou otevřenou. */
    others(path: string) {
      const list = dirty().filter(([, section]) => section.path !== path && section.valid);
      sent = new Map(list.map(([name, { files }]) => [name, files]));
      return list.map(([name, { files, base, tree }]) => ({ name, files, base, tree }));
    },
  };
}

declare global {
  interface Window { __nahled?: ReturnType<typeof install> }
}

if (typeof document !== 'undefined' && !window.__nahled) window.__nahled = install();
export {};
