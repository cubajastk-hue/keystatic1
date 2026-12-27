import { config, fields, singleton } from '@keystatic/core';

// Stejný editor jako dřív u příspěvků (tučné, kurzíva, seznamy, odkazy, nadpisy, tabulky).
// Obrázky v textu jsou vypnuté, fotky se nahrávají v polích „Fotka".
const rich = (label: string) => fields.markdoc({ label, options: { image: false } });

const siteSchema = {
  brand: fields.text({ label: 'Název značky' }),
  meta: fields.object(
    {
      title: fields.text({ label: 'Titulek v záložce prohlížeče' }),
      description: fields.text({ label: 'Popis pro vyhledávače', multiline: true }),
    },
    { label: 'Informace o stránce' }
  ),
  hero: fields.object(
    {
      headline: fields.text({
        label: 'Nadpis',
        multiline: true,
        description: 'Každý nový řádek se zobrazí jako samostatný řádek.',
      }),
      intro: rich('Úvodní text'),
      buttonLabel: fields.text({ label: 'Text tlačítka' }),
      image: fields.image({ label: 'Fotka', directory: 'public/images/hero', publicPath: '/images/hero/' }),
      imageAlt: fields.text({ label: 'Popis fotky' }),
      facts: fields.array(
        fields.object({
          value: fields.text({ label: 'Tučný text' }),
          label: fields.text({ label: 'Menší text' }),
        }),
        { label: 'Fakta pod úvodem', itemLabel: (props) => props.fields.value.value }
      ),
    },
    { label: 'Úvod' }
  ),
  work: fields.object(
    {
      title: fields.text({ label: 'Nadpis sekce' }),
      intro: rich('Krátký text'),
      items: fields.array(
        fields.object({
          title: fields.text({ label: 'Název projektu' }),
          description: rich('Popis'),
          url: fields.url({ label: 'Odkaz na web' }),
          image: fields.image({ label: 'Fotka', directory: 'public/images/work', publicPath: '/images/work/' }),
          imageAlt: fields.text({ label: 'Popis fotky' }),
          align: fields.select({
            label: 'Umístění',
            options: [
              { label: 'Vlevo', value: 'left' },
              { label: 'Uprostřed', value: 'center' },
              { label: 'Vpravo', value: 'right' },
            ],
            defaultValue: 'center',
          }),
          width: fields.integer({ label: 'Šířka (px)', defaultValue: 520, validation: { min: 160, max: 1200 } }),
          offsetX: fields.integer({ label: 'Posun do strany (px, mínus = doleva)', defaultValue: 0 }),
          offsetY: fields.integer({ label: 'Posun nahoru/dolů (px, mínus = nahoru)', defaultValue: 0 }),
        }),
        { label: 'Ukázky', itemLabel: (props) => props.fields.title.value }
      ),
    },
    { label: 'Ukázky prací' }
  ),
  references: fields.object(
    {
      title: fields.text({ label: 'Nadpis sekce' }),
      items: fields.array(
        fields.object({
          quote: rich('Citát'),
          name: fields.text({ label: 'Jméno' }),
          role: fields.text({ label: 'Firma / role' }),
        }),
        { label: 'Reference', itemLabel: (props) => props.fields.name.value }
      ),
    },
    { label: 'Reference' }
  ),
  pricing: fields.object(
    {
      title: fields.text({ label: 'Nadpis sekce' }),
      note: rich('Poznámka pod ceníkem'),
      plans: fields.array(
        fields.object({
          name: fields.text({ label: 'Název balíčku' }),
          text: rich('Co obsahuje'),
          price: fields.text({ label: 'Cena' }),
        }),
        { label: 'Balíčky', itemLabel: (props) => props.fields.name.value }
      ),
    },
    { label: 'Ceník' }
  ),
  faq: fields.object(
    {
      title: fields.text({ label: 'Nadpis sekce' }),
      items: fields.array(
        fields.object({
          question: fields.text({ label: 'Otázka' }),
          answer: rich('Odpověď'),
        }),
        { label: 'Otázky', itemLabel: (props) => props.fields.question.value }
      ),
    },
    { label: 'FAQ' }
  ),
  contact: fields.object(
    {
      title: fields.text({ label: 'Nadpis' }),
      text: rich('Text'),
      email: fields.text({ label: 'E-mail' }),
      phone: fields.text({ label: 'Telefon' }),
      buttonLabel: fields.text({ label: 'Text tlačítka' }),
    },
    { label: 'Kontakt' }
  ),
};

export default config({
  storage: { kind: 'github', repo: 'cubajastk-hue/keystatic1' },
  singletons: {
    site: singleton({
      label: 'Portfolio (EN)',
      path: 'src/content/site/',
      format: { data: 'json' },
      schema: siteSchema,
    }),
    siteCs: singleton({
      label: 'Portfolio (CZ)',
      path: 'src/content/site-cs/',
      format: { data: 'json' },
      schema: siteSchema,
    }),
  },
});