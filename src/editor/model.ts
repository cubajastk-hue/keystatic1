// Soubory jedné sekce jako obyčejná data: delší texty (.mdoc) a fotky se vloží na svoje místo.
// Díky tomu jde položky mazat a řadit jako běžný seznam a pak je zase rozepsat do souborů.

export type Files = Map<string, Uint8Array>;

export class Rich {
  constructor(public text = '') {}
}
export class Photo {
  constructor(public bytes: Uint8Array, public extension: string) {}
}

/** src/content/cs/work → { json: src/content/cs/work.json, photos: public/images/cs/work } */
const places = (base: string) => ({
  json: `${base}.json`,
  photos: base.replace(/^src\/content/, 'public/images'),
});

const at = (data: any, keys: string[]) => keys.reduce((value, key) => value?.[key], data);

export function unpack(files: Files, base: string): any {
  const { json } = places(base);
  const text = (path: string) => new TextDecoder().decode(files.get(path));
  const data = JSON.parse(text(json));
  for (const path of files.keys()) {
    if (!path.startsWith(`${base}/`) || !path.endsWith('.mdoc')) continue;
    const keys = path.slice(base.length + 1, -'.mdoc'.length).split('/');
    const last = keys.pop()!;
    const target = at(data, keys);
    if (target) target[last] = new Rich(text(path));
  }
  const photos = (value: any) => {
    for (const [key, item] of Object.entries(value)) {
      if (key === 'image' && typeof item === 'string') {
        const bytes = files.get(`public${item}`);
        if (bytes) value[key] = new Photo(bytes, item.split('.').pop() ?? '');
      } else if (item && typeof item === 'object' && !(item instanceof Rich)) photos(item);
    }
  };
  photos(data);
  return data;
}

export function pack(data: any, base: string): Files {
  const { json, photos } = places(base);
  const files: Files = new Map();
  const encode = (text: string) => new TextEncoder().encode(text);
  const plain = (value: any, path: string): any => {
    if (value instanceof Rich) {
      files.set(`${base}${path}.mdoc`, encode(value.text));
      return undefined;
    }
    if (value instanceof Photo) {
      const file = `${photos}${path}.${value.extension}`;
      files.set(file, value.bytes);
      return file.replace(/^public/, '');
    }
    if (Array.isArray(value)) return value.map((item, i) => plain(item, `${path}/${i}`));
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item, `${path}/${key}`)]));
    }
    return value;
  };
  const main = plain(data, '');
  files.set(json, encode(JSON.stringify(main)));
  return files;
}

/** Zapíše hodnotu na místo jako "items.0.title". */
export function put(data: any, path: string, value: unknown) {
  const keys = path.split('.');
  const last = keys.pop()!;
  const target = keys.reduce((item, key) => (item[key] ??= {}), data);
  target[last] = value;
}

export const sameFiles = (a: Files, b: Files) =>
  a.size === b.size &&
  [...a].every(([path, bytes]) => {
    const other = b.get(path);
    return other === bytes || (other?.length === bytes.length && bytes.every((byte, i) => byte === other[i]));
  });
