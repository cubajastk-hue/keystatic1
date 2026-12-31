// Volné posouvání a zvětšování fotek a řazení položek tažením. Běží jen uvnitř editoru.

type Place = { offsetX: number; offsetY: number; width: number };
type Tools = {
  /** Zapíše nové umístění projektu do formuláře. */
  place: (index: number, value: Place) => void;
  /** Přesune položku seznamu na jiné místo. */
  move: (list: string, from: number, to: number) => void;
};

const EDGE = 24; // kolik nejmíň zbývá od fotky k okraji stránky
const SNAP = 8;
const between = (value: number, min: number, max: number) => Math.min(Math.max(value, Math.min(min, max)), max);

export function attachDrag(doc: Document, tools: Tools) {
  const view = doc.defaultView!;
  const root = doc.documentElement;
  let active = false;

  const part = (className: string) => {
    const el = doc.createElement('div');
    el.className = className;
    el.hidden = true;
    root.append(el);
    return el;
  };
  const line = part('ed-line');
  const chip = part('ed-chip');
  const showLine = (left: number, top: number, width: number, height: number) => {
    line.hidden = false;
    Object.assign(line.style, { left: `${left + view.scrollX}px`, top: `${top + view.scrollY}px`, width: `${width}px`, height: `${height}px` });
  };
  const showChip = (text: string, x: number, y: number) => {
    chip.hidden = false;
    chip.textContent = text;
    chip.style.left = `${Math.min(x, root.clientWidth - chip.offsetWidth - 8) + view.scrollX}px`;
    chip.style.top = `${y + view.scrollY}px`;
  };

  /** Sleduje ukazatel do puštění. U okraje okna stránku sama posouvá. */
  const track = (start: PointerEvent, el: HTMLElement, on: { move: (x: number, y: number, free: boolean) => void; end: (done: boolean) => void }) => {
    let x = start.clientX;
    let y = start.clientY;
    let free = false;
    let moved = false;
    let frame = 0;
    el.setPointerCapture(start.pointerId);
    const tick = () => {
      const speed = y < 60 ? y - 60 : y > view.innerHeight - 60 ? y - view.innerHeight + 60 : 0;
      if (speed) {
        view.scrollBy({ top: Math.max(-24, Math.min(24, speed / 3)), behavior: 'instant' });
        on.move(x, y, free);
      }
      frame = view.requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      ({ clientX: x, clientY: y, altKey: free } = event);
      if (!moved) {
        if (Math.hypot(x - start.clientX, y - start.clientY) < 4) return;
        moved = active = true;
        root.classList.add('ed-busy');
        tick();
      }
      on.move(x, y, free);
    };
    const finish = (done: boolean) => {
      view.cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      doc.removeEventListener('keydown', key, true);
      root.classList.remove('ed-busy');
      line.hidden = chip.hidden = true;
      active = false;
      on.end(done && moved);
    };
    const up = () => finish(true);
    const cancel = () => finish(false);
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(); }
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    doc.addEventListener('keydown', key, true);
  };

  // ---------- Fotky ----------

  const photo = (media: HTMLElement) => {
    const item = media.closest<HTMLElement>('.work__item')!;
    const row = item.closest<HTMLElement>('.work__row')!;
    const section = item.closest('section')!.getBoundingClientRect();
    const value = (name: string) => parseFloat(item.style.getPropertyValue(name)) || 0;
    const css = item.style.cssText;
    const box = item.getBoundingClientRect();
    const track = row.getBoundingClientRect();
    const style = view.getComputedStyle(item);
    // Skutečné umístění, stránka ho může kvůli okrajům zkrátit.
    const first: Place = { offsetX: Math.round(parseFloat(style.left) || 0), offsetY: value('--y'), width: Math.round(box.width) };
    const page = root.clientWidth;
    const homeX = box.left - first.offsetX;
    const homeY = box.top - (parseFloat(style.top) || 0);
    let now = { ...first };
    const show = () => {
      item.style.setProperty('--x', `${now.offsetX}px`);
      item.style.setProperty('--y', `${now.offsetY}px`);
      item.style.setProperty('--w', `${now.width}px`);
    };
    return {
      item, first, box,
      get now() { return now; },
      /** Posun proti začátku. Vrací, u které svislé linky se fotka přichytila. */
      shift(dx: number, dy: number, snap: boolean) {
        let x = first.offsetX + dx;
        let guide: number | null = null;
        if (snap) {
          for (const [at, target] of [[0, track.left], [0.5, track.left + track.width / 2], [1, track.right]]) {
            const off = target - (homeX + x + box.width * at);
            if (Math.abs(off) <= SNAP) { x += off; guide = target; break; }
          }
        }
        now = {
          ...now,
          offsetX: Math.round(between(x, Math.max(-1200, EDGE - homeX), Math.min(1200, page - EDGE - homeX - box.width))),
          offsetY: Math.round(between(first.offsetY + dy, Math.max(-600, section.top + EDGE - homeY), Math.min(600, section.bottom - EDGE - homeY - box.height))),
        };
        show();
        return guide;
      },
      /** Změní šířku tak, aby levý horní roh zůstal na místě. */
      size(dx: number) {
        const width = Math.round(between(first.width + dx, 160, Math.min(1200, track.width, page - EDGE - box.left)));
        const share = { left: 0, center: 0.5, right: 1 }[row.dataset.align ?? 'center'] ?? 0.5;
        now = { ...now, width, offsetX: Math.round(first.offsetX + (width - first.width) * share) };
        show();
      },
      back() { item.style.cssText = css; },
      save() { tools.place(Number(media.dataset.free), now); },
    };
  };

  const wide = view.matchMedia('(min-width: 1000px)');
  doc.addEventListener('dragstart', (event) => {
    if ((event.target as Element).closest?.('[data-free], .ed-tools')) event.preventDefault();
  });

  doc.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || active) return;
    const target = event.target as Element;
    const grip = target.closest?.<HTMLElement>('[data-grip]');
    if (grip) { carry(event, grip); return; }
    const media = target.closest?.<HTMLElement>('[data-free]');
    if (!media || !wide.matches || target.closest('.ed-photo')) return;
    const handle = target.closest<HTMLElement>('.ed-size');
    const held = photo(media);
    const from = { x: event.clientX, y: event.clientY, scroll: view.scrollY };
    track(event, handle ?? media, {
      move(x, y, free) {
        held.item.classList.add('is-moving');
        if (handle) {
          held.size(x - from.x);
          showChip(`${held.now.width} px`, x + 16, y + 16);
          return;
        }
        const guide = held.shift(x - from.x, y - from.y + view.scrollY - from.scroll, !free);
        if (guide === null) line.hidden = true;
        else showLine(guide - 1, 0, 2, view.innerHeight);
      },
      end(done) {
        held.item.classList.remove('is-moving');
        if (done) held.save();
        else held.back();
      },
    });
  });

  // ---------- Řazení ----------

  const members = (list: string) =>
    [...doc.querySelectorAll<HTMLElement>(`[data-grip][data-list="${list}"]`)].map((grip) => {
      const el = grip.closest('.ed-tools')!.parentElement!;
      return el.closest<HTMLElement>('.work__row') ?? el;
    });

  const carry = (event: PointerEvent, grip: HTMLElement) => {
    const list = grip.dataset.list!;
    const from = Number(grip.dataset.i);
    const items = members(list);
    const sideways = grip.hasAttribute('data-row');
    let to = from;
    track(event, grip, {
      move(x, y) {
        items[from].classList.add('is-carried');
        showChip(grip.dataset.name || 'Položka', x + 14, y + 14);
        const boxes = items.map((item) => item.getBoundingClientRect());
        // Před kterou položkou se pustí.
        const found = boxes.findIndex((box) =>
          sideways
            ? y < box.top || (y <= box.bottom && x < box.left + box.width / 2)
            : y < box.top + box.height / 2
        );
        const slot = found < 0 ? items.length : found;
        to = slot > from ? slot - 1 : slot;
        const box = boxes[Math.min(slot, items.length - 1)];
        const after = slot === items.length;
        if (to === from) line.hidden = true;
        else if (sideways) showLine((after ? box.right + 6 : box.left - 10), box.top, 4, box.height);
        else showLine(box.left, after ? box.bottom + 8 : box.top - 12, box.width, 4);
      },
      end(done) {
        items[from].classList.remove('is-carried');
        if (done && to !== from) tools.move(list, from, to);
      },
    });
  };

  // ---------- Klávesnice ----------

  let wait = 0;
  let pending: ReturnType<typeof photo> | null = null;
  const flush = () => {
    view.clearTimeout(wait);
    pending?.save();
    pending = null;
    active = false;
  };
  doc.addEventListener('keydown', (event) => {
    const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[event.key];
    const target = event.target as HTMLElement;
    if (!step || !target.matches) return;
    if (target.matches('[data-grip]')) {
      event.preventDefault();
      const list = target.dataset.list!;
      const from = Number(target.dataset.i);
      const to = from + step[0] + step[1];
      const grips = doc.querySelectorAll<HTMLElement>(`[data-grip][data-list="${list}"]`);
      if (!grips[to]) return;
      tools.move(list, from, to);
      grips[to].focus();
      return;
    }
    const media = wide.matches && (target.matches('[data-free], .ed-size') ? target.closest<HTMLElement>('[data-free]') : null);
    if (!media) return;
    event.preventDefault();
    const amount = event.shiftKey ? 1 : 16;
    const held = photo(media);
    if (target.matches('.ed-size')) held.size((step[0] + step[1]) * amount);
    else held.shift(step[0] * amount, step[1] * amount, false);
    // Rychlé stisky za sebou se zapíšou najednou.
    active = true;
    pending = held;
    view.clearTimeout(wait);
    wait = view.setTimeout(flush, 350);
  });
  doc.addEventListener('focusout', () => { if (pending) flush(); });

  return { busy: () => active };
}
