import Markdoc from '@markdoc/markdoc';

// Obsah pro živý náhled: uložené soubory, přes které se položí neuložené z editoru.
const saved = import.meta.glob<string>('/src/content/{cs,en}/**/*.{json,mdoc}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Vrátí čtení sekce ve stejném tvaru, jaký dává Keystatic po uložení. */
export function readWithUnsaved(lang: 'cs' | 'en', section: string, unsaved: Record<string, string>) {
  return async (name: string): Promise<any> => {
    const base = `src/content/${lang}/${name.toLowerCase()}`;
    const files = name === section
      ? unsaved
      : Object.fromEntries(Object.entries(saved).map(([path, text]) => [path.slice(1), text]));
    const main = files[`${base}.json`];
    if (main === undefined) return null;
    const data = JSON.parse(main);
    // Delší texty jsou v samostatných souborech, třeba work/items/0/description.mdoc.
    for (const [path, text] of Object.entries(files)) {
      if (!path.startsWith(`${base}/`) || !path.endsWith('.mdoc')) continue;
      const keys = path.slice(base.length + 1, -'.mdoc'.length).split('/');
      const last = keys.pop()!;
      const target = keys.reduce((value: any, key) => value?.[key], data);
      if (target && typeof target === 'object') target[last] = { node: Markdoc.parse(text) };
    }
    return data;
  };
}
