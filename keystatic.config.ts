import { config, fields, collection } from '@keystatic/core';

export default config({
  // Lokální režim: edituje soubory přímo na disku (npm run dev -> /keystatic).
  // Pro editaci na nasazeném webu přepni na GitHub režim, viz README.
  storage: { kind: 'github', repo: 'cubajastk-hue/keystatic1' },
  collections: {
    posts: collection({
      label: 'Příspěvky',
      slugField: 'title',
      path: 'src/content/posts/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Titulek' } }),
        content: fields.markdoc({ label: 'Obsah' }),
      },
    }),
  },
});
