import { icon } from './icons';

// Nabídka na pravé tlačítko (nebo tlačítko se třemi tečkami). Běží jen uvnitř editoru.
// Co v ní bude, rozhoduje describe() v preview.ts, tady je jen vzhled a ovládání.

export type MenuItem = { label: string; icon: Parameters<typeof icon>[0]; run: () => void; danger?: boolean };
/** Skupiny oddělené čárou a blok, kterého se nabídka týká. */
export type Menu = { block: Element; groups: MenuItem[][] };

export function attachMenu(doc: Document, describe: (target: Element) => Menu | null, isEditing: (target: Element) => boolean) {
  const view = doc.defaultView!;
  const root = doc.documentElement;
  const box = doc.createElement('div');
  box.className = 'ed-menu';
  box.hidden = true;
  box.tabIndex = -1;
  box.setAttribute('role', 'menu');
  // Mimo <body>, aby ji překreslování stránky nesmazalo.
  root.append(box);

  let picked: Element | null = null;
  let opener: HTMLElement | null = null;

  const close = (back = false) => {
    if (box.hidden) return;
    box.hidden = true;
    picked?.classList.remove('is-picked');
    opener?.setAttribute('aria-expanded', 'false');
    if (back) opener?.focus({ preventScroll: true });
    picked = opener = null;
  };

  const open = (target: Element, x: number, y: number, button: HTMLElement | null, keyboard: boolean) => {
    close();
    const menu = describe(target);
    if (!menu) return false;
    picked = menu.block;
    picked.classList.add('is-picked');
    opener = button;
    opener?.setAttribute('aria-expanded', 'true');
    box.replaceChildren();
    menu.groups.filter((group) => group.length).forEach((group, i) => {
      if (i) box.append(doc.createElement('hr'));
      for (const item of group) {
        const row = doc.createElement('button');
        row.type = 'button';
        row.tabIndex = -1;
        row.setAttribute('role', 'menuitem');
        if (item.danger) row.className = 'is-danger';
        row.innerHTML = icon(item.icon);
        row.append(item.label);
        row.addEventListener('click', () => { close(); item.run(); });
        box.append(row);
      }
    });
    box.hidden = false;
    const left = Math.min(x, root.clientWidth - box.offsetWidth - 8);
    const top = y + box.offsetHeight + 8 > view.innerHeight ? y - box.offsetHeight : y;
    box.style.left = `${Math.max(8, left) + view.scrollX}px`;
    box.style.top = `${Math.max(8, top) + view.scrollY}px`;
    (keyboard ? box.querySelector('button')! : box).focus({ preventScroll: true });
    return true;
  };

  // Pravé tlačítko samo nezačne psát, jen vybere blok.
  doc.addEventListener('mousedown', (event) => {
    if (event.button === 2 && !isEditing(event.target as Element)) event.preventDefault();
  });
  doc.addEventListener('contextmenu', (event) => {
    const target = event.target as Element;
    if (box.contains(target)) { event.preventDefault(); return; }
    // V rozepsaném textu zůstává nabídka prohlížeče: kopírovat, vložit, opravit překlep.
    if (isEditing(target)) { close(); return; }
    const area = target.getBoundingClientRect();
    const keyboard = !event.clientX && !event.clientY;
    if (open(target, keyboard ? area.left : event.clientX, keyboard ? area.bottom : event.clientY, null, keyboard)) event.preventDefault();
  });
  doc.addEventListener('pointerdown', (event) => {
    const target = event.target as Element;
    if (!box.contains(target) && !target.closest?.('[data-menu]')) close();
  }, true);
  doc.addEventListener('click', (event) => {
    const button = (event.target as Element).closest?.<HTMLElement>('[data-menu]');
    if (!button) return;
    event.preventDefault();
    if (button === opener) { close(true); return; }
    const area = button.getBoundingClientRect();
    open(button, area.left, area.bottom + 6, button, event.detail === 0);
  });
  box.addEventListener('keydown', (event) => {
    const rows = [...box.querySelectorAll('button')];
    const at = rows.indexOf(doc.activeElement as HTMLButtonElement);
    const next = ({ ArrowDown: at + 1, ArrowUp: at < 0 ? rows.length - 1 : at - 1, Home: 0, End: rows.length - 1 } as Record<string, number>)[event.key];
    if (next !== undefined) rows[(next + rows.length) % rows.length].focus();
    else if (event.key === 'Escape' || event.key === 'Tab') close(true);
    else return;
    event.preventDefault();
    event.stopPropagation();
  });
  view.addEventListener('blur', () => close());
  view.addEventListener('resize', () => close());

  return { close };
}
