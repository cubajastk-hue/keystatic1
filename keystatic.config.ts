import { config, fields, singleton } from '@keystatic/core';

// Stejný editor jako dřív u příspěvků. Obrázky v textu jsou vypnuté (fotky mají vlastní pole).
const rich = (label: string, description?: string) =>
  fields.markdoc({ label, description, options: { image: false } });

const settingsSchema = {
  brand: fields.text({
    label: 'Název značky',
    description: 'Zobrazuje se vlevo nahoře v záhlaví a dole v patičce.',
  }),
  meta: fields.object(
    {
      title: fields.text({ label: 'Titulek v záložce prohlížeče' }),
      description: fields.text({
        label: 'Popis pro vyhledávače',
        multiline: true,
        description: 'Krátká věta, kterou ukazuje Google pod odkazem na web.',
      }),
    },
    { label: 'Informace pro vyhledávače' }
  ),
};

const heroSchema = {
  headline: fields.text({
    label: 'Velký nadpis',
    multiline: true,
    description: 'Úplně nahoře na stránce. Každý nový řádek je samostatný řádek.',
  }),
  intro: rich('Úvodní text pod nadpisem'),
  buttonLabel: fields.text({ label: 'Text tlačítka', description: 'Tlačítko pod úvodním textem, vede ke kontaktu.' }),
  image: fields.image({
    label: 'Fotka v živé ukázce',
    description: 'Fotka na šířku (3 : 2) v ukázce vedle nadpisu. Nahradí fotku první firmy. Dokud není nahraná, ukazuje se vzorová.',
    directory: 'public/images/hero',
    publicPath: '/images/hero/',
  }),
  imageAlt: fields.text({ label: 'Popis fotky (pro nevidomé)' }),
  facts: fields.array(
    fields.object({
      value: fields.text({ label: 'Tučný text' }),
      label: fields.text({ label: 'Menší text pod ním' }),
    }),
    {
      label: 'Fakta pod úvodem',
      description: 'Pruh s krátkými údaji pod úvodní částí (třeba „3 roky" a popisek).',
      itemLabel: (props) => props.fields.value.value,
    }
  ),
};

const workSchema = {
  title: fields.text({ label: 'Nadpis sekce' }),
  intro: rich('Krátký text pod nadpisem'),
  items: fields.array(
    fields.object({
      title: fields.text({ label: 'Název projektu' }),
      description: rich('Popis projektu'),
      url: fields.url({ label: 'Odkaz na web', description: 'Nepovinné. Zobrazí se jako odkaz pod fotkou.' }),
      image: fields.image({ label: 'Fotka', directory: 'public/images/work', publicPath: '/images/work/' }),
      imageAlt: fields.text({ label: 'Popis fotky (pro nevidomé)' }),
      align: fields.select({
        label: 'Umístění fotky',
        options: [
          { label: 'Vlevo', value: 'left' },
          { label: 'Uprostřed', value: 'center' },
          { label: 'Vpravo', value: 'right' },
        ],
        defaultValue: 'center',
      }),
      width: fields.integer({ label: 'Šířka (px)', defaultValue: 520, validation: { min: 160, max: 1200 } }),
      offsetX: fields.integer({
        label: 'Posun do strany (px)',
        description: 'Mínus = doleva. Platí jen na velkých obrazovkách (od 1000 px).',
        defaultValue: 0,
      }),
      offsetY: fields.integer({
        label: 'Posun nahoru/dolů (px)',
        description: 'Mínus = nahoru. Platí jen na velkých obrazovkách (od 1000 px).',
        defaultValue: 0,
      }),
    }),
    { label: 'Projekty (přidávej, mazej a přesouvej)', itemLabel: (props) => props.fields.title.value }
  ),
};

const referencesSchema = {
  title: fields.text({ label: 'Nadpis sekce' }),
  items: fields.array(
    fields.object({
      quote: rich('Citát'),
      name: fields.text({ label: 'Jméno' }),
      role: fields.text({ label: 'Firma / role' }),
    }),
    { label: 'Reference', itemLabel: (props) => props.fields.name.value }
  ),
};

const pricingSchema = {
  title: fields.text({ label: 'Nadpis sekce' }),
  note: rich('Poznámka pod ceníkem'),
  plans: fields.array(
    fields.object({
      name: fields.text({ label: 'Název balíčku' }),
      text: rich('Co obsahuje'),
      price: fields.text({ label: 'Cena', description: 'Třeba „od 12 000 Kč" nebo „Na dotaz".' }),
    }),
    { label: 'Balíčky', itemLabel: (props) => props.fields.name.value }
  ),
};

const faqSchema = {
  title: fields.text({ label: 'Nadpis sekce' }),
  items: fields.array(
    fields.object({
      question: fields.text({ label: 'Otázka' }),
      answer: rich('Odpověď'),
    }),
    { label: 'Otázky', itemLabel: (props) => props.fields.question.value }
  ),
};

const contactSchema = {
  title: fields.text({ label: 'Velký nadpis' }),
  text: rich('Text pod nadpisem'),
  email: fields.text({ label: 'E-mail' }),
  phone: fields.text({ label: 'Telefon', description: 'Nepovinné. Když zůstane prázdné, na webu se nezobrazí.' }),
  buttonLabel: fields.text({ label: 'Text tlačítka' }),
};

// Jedna stránka v adminu = jedna sekce webu. Soubory: src/content/<jazyk>/<sekce>.json
const sections = (code: 'en' | 'cs', tag: string) => ({
  [`${code}Settings`]: singleton({
    label: `Nastavení webu (${tag})`,
    path: `src/content/${code}/settings`,
    format: { data: 'json' },
    schema: settingsSchema,
  }),
  [`${code}Hero`]: singleton({
    label: `Úvod (${tag})`,
    path: `src/content/${code}/hero`,
    format: { data: 'json' },
    schema: heroSchema,
  }),
  [`${code}Work`]: singleton({
    label: `Ukázky prací (${tag})`,
    path: `src/content/${code}/work`,
    format: { data: 'json' },
    schema: workSchema,
  }),
  [`${code}References`]: singleton({
    label: `Reference (${tag})`,
    path: `src/content/${code}/references`,
    format: { data: 'json' },
    schema: referencesSchema,
  }),
  [`${code}Pricing`]: singleton({
    label: `Ceník (${tag})`,
    path: `src/content/${code}/pricing`,
    format: { data: 'json' },
    schema: pricingSchema,
  }),
  [`${code}Faq`]: singleton({
    label: `FAQ (${tag})`,
    path: `src/content/${code}/faq`,
    format: { data: 'json' },
    schema: faqSchema,
  }),
  [`${code}Contact`]: singleton({
    label: `Kontakt (${tag})`,
    path: `src/content/${code}/contact`,
    format: { data: 'json' },
    schema: contactSchema,
  }),
});

const order = (code: string) => [
  `${code}Hero`,
  `${code}Work`,
  `${code}References`,
  `${code}Pricing`,
  `${code}Faq`,
  `${code}Contact`,
  `${code}Settings`,
];

export default config({
  storage: { kind: 'github', repo: 'cubajastk-hue/keystatic1' },
  ui: {
    navigation: {
      'Web anglicky (adresa /)': order('en'),
      'Web česky (adresa /cs/)': order('cs'),
    },
  },
  singletons: {
    ...sections('en', 'EN'),
    ...sections('cs', 'CZ'),
  },
});