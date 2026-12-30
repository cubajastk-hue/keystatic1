// Živý náhled v editoru: vpravo vedle formuláře ukazuje stránku i s neuloženými změnami.
// Neuložený obsah posílá do src/pages/nahled.astro a do stránky promítne jen rozdíly.
// Do Keystaticu se napojuje v keystatic-patch.mjs. Když náhled selže, formulář a ukládání běží dál.

type Files = { path: string; contents: Uint8Array }[];
type Entry = { name: string; url: string; files: () => Files };

const css = `
#nahled, #nahled-open { font-family: var(--kui-typography-font-family-base, system-ui, sans-serif); color: var(--ed-text); }
#nahled { position: fixed; z-index: 200000; inset: 0 0 0 auto; width: var(--nahled); display: flex; flex-direction: column; background: var(--ed-soft); border-left: 1px solid var(--ed-line); }
#nahled[hidden], #nahled-open[hidden] { display: none; }
#nahled header { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-height: 63px; box-sizing: border-box; padding: 8px 16px; border-bottom: 1px solid var(--ed-line); }
#nahled h2 { margin: 0; font-size: 16px; font-weight: 700; }
#nahled [role="status"] { flex: 1 1 8rem; margin: 0; font-size: 13px; line-height: 1.35; color: var(--ed-muted); }
#nahled button, #nahled-open { min-height: 40px; padding: 0 14px; font-size: 14px; font-weight: 600; color: inherit; background: transparent; border: 1px solid var(--ed-line); border-radius: 8px; cursor: pointer; }
#nahled button { font-family: inherit; }
#nahled button:hover { border-color: currentColor; }
#nahled button:focus-visible, #nahled-open:focus-visible { outline: 2px solid var(--ed-link); outline-offset: 2px; }
#nahled .sizes { display: flex; }
#nahled .sizes button:first-child { border-radius: 8px 0 0 8px; }
#nahled .sizes button:last-child { border-radius: 0 8px 8px 0; border-left: 0; }
#nahled .sizes button[aria-pressed="true"] { background: var(--ed-link); border-color: var(--ed-link); color: var(--ed-soft); }
#nahled .google { padding: 12px 16px; background: #fff; color: #474747; font: 14px/1.5 Arial, sans-serif; border-bottom: 1px solid var(--ed-line); }
#nahled .google strong { display: block; font-size: 20px; line-height: 1.3; font-weight: 400; color: #1a0dab; }
#nahled .stage { position: relative; flex: 1; min-height: 0; overflow: hidden; }
#nahled iframe { position: absolute; top: 0; left: 50%; border: 0; background: #fff; transform-origin: 0 0; }
#nahled-open { position: fixed; z-index: 200000; right: 20px; bottom: 20px; padding: 0 20px; min-height: 48px; background: var(--ed-link); border-color: var(--ed-link); color: var(--ed-soft); box-shadow: 0 4px 16px rgb(0 0 0 / 0.3); }
@media (min-width: 1100px) {
  html { --nahled: calc((100vw - 255px) * 0.56); }
  html.has-nahled body > astro-island > .kui-theme,
  html.has-nahled .kui-theme div:has(> div > [role="dialog"]) { width: calc(100% - var(--nahled)); }
  html.has-nahled .kui-theme div:has(> [role="dialog"]) { max-width: calc(100% - 32px); }
}
@media (max-width: 1099px) { html { --nahled: 100vw; } }
`;

const sizes = { desktop: 1100, mobile: 390 };

function install() {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  const pane = document.createElement('aside');
  pane.id = 'nahled';
  pane.hidden = true;
  pane.setAttribute('aria-label', 'Živý náhled webu');
  // Náhled zůstane použitelný i při otevřeném okně s položkou.
  pane.setAttribute('data-react-aria-top-layer', 'true');
  pane.innerHTML = `
    <header>
      <h2>Náhled</h2>
      <p role="status"></p>
      <div class="sizes" role="group" aria-label="Velikost náhledu">
        <button type="button" data-size="desktop">Počítač</button><button type="button" data-size="mobile">Mobil</button>
      </div>
      <button type="button" data-close>Skrýt</button>
    </header>
    <div class="google" hidden>Takhle to může vypadat v Googlu:<strong></strong><span></span></div>
    <div class="stage"><iframe title="Náhled webu"></iframe></div>`;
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
  const wide = matchMedia('(min-width: 1100px)');

  let entry: Entry | null = null;
  let open = wide.matches && localStorage.getItem('nahled') !== 'skryty';
  let size: keyof typeof sizes = 'desktop';
  let ready = false; // stránka v rámu je načtená
  let previous: Document | null = null; // naposledy promítnutá podoba stránky
  let timer = 0;
  let busy = false;
  let again = false;

  // ---------- Velikost a zobrazení ----------

  const fit = () => {
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth) return;
    const width = sizes[size];
    const scale = Math.min(1, clientWidth / width);
    frame.style.width = `${width}px`;
    frame.style.height = `${clientHeight / scale}px`;
    frame.style.transform = `scale(${scale}) translateX(-50%)`;
    pane.querySelectorAll<HTMLElement>('[data-size]').forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.size === size))
    );
  };

  const layout = () => {
    const theme = [...document.querySelectorAll('.kui-theme')].find((el) => el !== pane && el !== opener);
    if (theme && pane.className !== theme.className) pane.className = opener.className = theme.className;
    pane.hidden = !entry || !open;
    opener.hidden = !entry || open;
    document.documentElement.classList.toggle('has-nahled', !pane.hidden && wide.matches);
    fit();
  };

  const toggle = (value: boolean) => {
    open = value;
    if (wide.matches) localStorage.setItem('nahled', value ? 'zobrazeny' : 'skryty');
    layout();
    if (value) { load(); if (ready) jump(); schedule(0); }
    (value ? find('[data-close]') : opener).focus();
  };

  find('[data-close]').addEventListener('click', () => toggle(false));
  opener.addEventListener('click', () => toggle(true));
  pane.querySelectorAll<HTMLElement>('[data-size]').forEach((button) =>
    button.addEventListener('click', () => { size = button.dataset.size as keyof typeof sizes; fit(); jump(); })
  );
  new ResizeObserver(fit).observe(stage);
  wide.addEventListener('change', () => { open = wide.matches && localStorage.getItem('nahled') !== 'skryty'; layout(); if (open) { load(); schedule(0); } });
  // Přepnutí světlého a tmavého vzhledu editoru.
  new MutationObserver(() => { if (entry) layout(); }).observe(document.documentElement, {
    subtree: true, attributes: true, attributeFilter: ['class'],
  });

  // ---------- Stránka v rámu ----------

  const home = () => entry!.url.split('#')[0];

  const jump = () => {
    const anchor = entry?.url.split('#')[1];
    const page = frame.contentDocument;
    if (!page?.body) return;
    page.documentElement.style.scrollBehavior = 'auto';
    if (anchor) page.getElementById(anchor)?.scrollIntoView();
    else frame.contentWindow!.scrollTo(0, 0);
  };

  const load = () => {
    if (!entry || !open) return;
    const src = `${home()}?nahled`;
    if (frame.getAttribute('src') === src) return;
    ready = false;
    previous = null;
    frame.src = src;
  };

  frame.addEventListener('load', () => {
    const page = frame.contentDocument;
    if (!page || !frame.getAttribute('src')) return;
    ready = true;
    previous = null;
    // Odkazy by z náhledu odešly jinam, fungují jen ty v rámci stránky.
    page.addEventListener('click', (event) => {
      const link = (event.target as Element).closest?.('a');
      if (link && !link.getAttribute('href')?.startsWith('#')) event.preventDefault();
    });
    jump();
    schedule(0);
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
    const element = live as Element;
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
      const place = live.childNodes[i] ?? null;
      const match = id ? [...live.childNodes].find((item) => (item as Element).id === id) : place;
      if (match && match.nodeName === child.nodeName && ((match as Element).id || '') === (id || '')) {
        if (match !== place) live.insertBefore(match, place);
        patch(match, oldOf(child, i), child, changed);
      } else {
        const added = live.ownerDocument!.importNode(child, true);
        live.insertBefore(added, place);
        changed.push(added);
      }
    });
    while (live.childNodes.length > next.childNodes.length) {
      live.lastChild!.remove();
      changed.push(live);
    }
  };

  /** Když je změna mimo výřez, náhled k ní dojede. */
  const reveal = (changed: Node[]) => {
    const target = changed.map((node) => (node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement)).find(Boolean);
    if (!target?.isConnected) return;
    const box = target.getBoundingClientRect();
    const height = frame.contentWindow!.innerHeight;
    if (box.bottom < 60 || box.top > height - 60) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  // Vybraná, ještě neuložená fotka se ukáže přímo z paměti prohlížeče.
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
    try {
      const texts: Record<string, string> = {};
      const images = new Map<string, string>();
      for (const { path, contents } of current.files()) {
        if (/\.(json|mdoc)$/.test(path)) texts[path] = new TextDecoder().decode(contents);
        else images.set(path.replace(/^public/, ''), photoUrl(contents));
      }
      const response = await fetch('/nahled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: current.name.slice(0, 2), section: current.name.slice(2), files: texts }),
      });
      if (!response.ok) throw new Error(`Náhled: ${response.status}`);
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (entry?.name !== current.name || !ready) return;
      next.querySelectorAll('img').forEach((img) => {
        const url = images.get(decodeURI(img.getAttribute('src') ?? ''));
        if (url) img.setAttribute('src', url);
      });
      const changed: Node[] = [];
      const first = !previous;
      patch(frame.contentDocument!.body, previous?.body ?? null, next.body, changed);
      previous = next;
      if (first) jump();
      else reveal(changed);
      google.hidden = !current.name.endsWith('Settings');
      google.querySelector('strong')!.textContent = next.title;
      google.querySelector('span')!.textContent = next.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
      status.textContent = 'Mění se při psaní. Zveřejní se až po uložení.';
    } catch (error) {
      console.warn(error);
      status.textContent = 'Náhled se teď neobnovil. Upravovat a ukládat můžete dál.';
    } finally {
      busy = false;
      if (again) { again = false; schedule(0); }
    }
  };

  const schedule = (delay = 120) => {
    clearTimeout(timer);
    timer = window.setTimeout(refresh, delay);
  };

  let leaving = 0;
  return {
    show(next: Entry) {
      clearTimeout(leaving);
      const moved = entry?.name !== next.name;
      entry = next;
      if (moved) {
        previous = null;
        layout();
        load();
        if (ready) jump();
      }
      schedule(moved ? 0 : 120);
    },
    hide() {
      leaving = window.setTimeout(() => { entry = null; layout(); }, 50);
    },
  };
}

declare global {
  interface Window { __nahled?: ReturnType<typeof install> }
}

if (typeof document !== 'undefined' && !window.__nahled) window.__nahled = install();
export {};
