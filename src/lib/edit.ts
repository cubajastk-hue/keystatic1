// Značky pro psaní přímo do stránky v editoru. Na veřejném webu nevracejí nic.
// Místo se zapisuje jako "Sekce:cesta", třeba "Work:items.0.title". Čte je src/editor/preview.ts.

type Kind = 'text' | 'lines' | 'rich';

export function marks(locals: App.Locals) {
  const on = locals.edit === true;
  const place = (kind: Kind) => (path: string, label: string, extra: Record<string, unknown> = {}) =>
    on
      ? {
          'data-edit': path,
          'data-kind': kind,
          'data-placeholder': label,
          'aria-label': label,
          'aria-multiline': kind === 'text' ? undefined : 'true',
          role: 'textbox',
          contenteditable: 'true',
          draggable: 'false',
          ...extra,
        }
      : {};
  /** Sekce, kterou jde vybrat pravým tlačítkem. */
  const section = (name: string) => (on ? { 'data-section': name } : {});
  return { on, section, text: place('text'), lines: place('lines'), rich: place('rich') };
}
