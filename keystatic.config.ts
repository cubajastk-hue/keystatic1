import { config, fields, singleton } from '@keystatic/core';
import { BrandMark, group, guide } from './src/editor/ui';

type Code = 'en' | 'cs';

// Lišta u textů má jen to, co se na webu hodí: tučné, kurzíva, odkaz a seznamy.
const rich = (label: string, description?: string) =>
  fields.markdoc({
    label,
    description,
    options: {
      image: false,
      heading: false,
      strikethrough: false,
      code: false,
      codeBlock: false,
      blockquote: false,
      table: false,
      divider: false,
    },
  });

const required = { isRequired: true } as const;
const sectionTitle = () => fields.text({ label: 'Nadpis sekce', validation: required });

// Každý jazyk má vlastní složku na fotky, aby si je čeština a angličtina nepřepisovaly.
const photo = (code: Code, section: string, label: string, description: string) =>
  fields.image({
    label,
    description,
    directory: `public/images/${code}/${section}`,
    publicPath: `/images/${code}/${section}/`,
  });

const photoAlt = () =>
  fields.text({
    label: 'Co je na fotce',
    description: 'Jedna krátká věta pro nevidomé a pro Google. Třeba „Bochníky chleba v polici“.',
  });

const settingsSchema = (home: string) => ({
  help: guide('Název firmy a to, jak web vypadá ve výsledcích Googlu.', home),
  brand: fields.text({
    label: 'Název firmy',
    description: 'Zobrazuje se vlevo nahoře a dole v patičce.',
    validation: required,
  }),
  meta: fields.object(
    {
      title: fields.text({
        label: 'Titulek',
        description: 'Modrý odkaz v Googlu a text na záložce prohlížeče. Ideálně do 60 znaků.',
      }),
      description: fields.text({
        label: 'Popis',
        multiline: true,
        description: 'Šedý text pod odkazem v Googlu. Jedna až dvě věty, ideálně do 155 znaků.',
      }),
    },
    { label: 'Google a záložka prohlížeče' }
  ),
});

const heroSchema = (code: Code, home: string) => ({
  help: guide('První věc, kterou návštěvník uvidí: nadpis, krátký text, tlačítko a ukázka s fotkou.', home),
  headline: fields.text({
    label: 'Velký nadpis',
    multiline: true,
    description: 'Klávesou Enter určíte, kde se nadpis zalomí. Nejlépe vypadají dva až tři krátké řádky.',
    validation: required,
  }),
  intro: rich('Text pod nadpisem', 'Dvě až tři věty: co děláte a pro koho.'),
  buttonLabel: fields.text({ label: 'Text tlačítka', description: 'Tlačítko vede na kontakt.', validation: required }),
  photoGroup: group('Fotka', 'Nahradí fotku první firmy v živé ukázce. Bez ní se ukazuje vzorová fotka.'),
  image: photo(code, 'hero', 'Fotka v ukázce', 'Na šířku, poměr stran 3 : 2, ideálně 1200 × 800 px.'),
  imageAlt: photoAlt(),
  factsGroup: group('Fakta pod úvodem', 'Pruh s krátkými údaji. Nejlépe vypadají tři.'),
  facts: fields.array(
    fields.object(
      {
        value: fields.text({ label: 'Tučně', description: 'Třeba „3 roky“.', validation: required }),
        label: fields.text({ label: 'Menším písmem', description: 'Třeba „tvorby webů“.' }),
      },
      { layout: [5, 7] }
    ),
    {
      label: 'Seznam faktů',
      itemLabel: (props) => [props.fields.value.value, props.fields.label.value].filter(Boolean).join(' – ') || 'Nový fakt',
    }
  ),
});

const alignNames = { left: 'vlevo', center: 'uprostřed', right: 'vpravo' };

const workSchema = (code: Code, home: string) => ({
  help: guide('Projekty s fotkou a popisem. Kliknutím na projekt ho upravíte, tažením změníte pořadí.', `${home}#work`),
  title: sectionTitle(),
  intro: rich('Text pod nadpisem', 'Nepovinné. Jedna až dvě věty.'),
  items: fields.array(
    fields.object(
      {
        title: fields.text({ label: 'Název projektu', validation: required }),
        description: rich('Popis', 'Dvě až tři věty: pro koho web je a co umí.'),
        url: fields.url({
          label: 'Odkaz na web',
          description: 'Nepovinné. Celá adresa včetně https://. Bez ní se odkaz nezobrazí.',
        }),
        photoGroup: group('Fotka'),
        image: photo(code, 'work', 'Fotka projektu', 'Ideálně aspoň 1200 px na šířku. Bez ní se ukazuje vzorová fotka.'),
        imageAlt: photoAlt(),
        placeGroup: group('Umístění na stránce', 'Nejrychlejší je chytit fotku přímo na stránce. Na mobilu je fotka vždy přes celou šířku.'),
        align: fields.select({
          label: 'Strana',
          options: [
            { label: 'Vlevo', value: 'left' },
            { label: 'Uprostřed', value: 'center' },
            { label: 'Vpravo', value: 'right' },
          ],
          defaultValue: 'center',
        }),
        width: fields.integer({
          label: 'Šířka v px',
          description: '160 až 1200. Běžně 420 až 680.',
          defaultValue: 520,
          validation: { min: 160, max: 1200 },
        }),
        offsetX: fields.integer({
          label: 'Posun do strany v px',
          description: 'Mínus posune doleva. 0 = bez posunu.',
          defaultValue: 0,
          validation: { min: -1200, max: 1200 },
        }),
        offsetY: fields.integer({
          label: 'Posun nahoru a dolů v px',
          description: 'Mínus posune nahoru. 0 = bez posunu.',
          defaultValue: 0,
          validation: { min: -600, max: 600 },
        }),
      },
      { layout: [12, 12, 12, 12, 12, 12, 12, 6, 6, 6, 6] }
    ),
    {
      label: 'Projekty',
      description: 'Nový projekt přidáte tlačítkem Přidat.',
      itemLabel: (props) =>
        `${props.fields.title.value || 'Nový projekt'} (${alignNames[props.fields.align.value]})`,
    }
  ),
});

const referencesSchema = (home: string) => ({
  help: guide('Co o vás říkají klienti. Zveřejňujte jen skutečné citáty, se kterými klient souhlasil.', `${home}#references`),
  title: sectionTitle(),
  note: fields.text({
    label: 'Poznámka pod nadpisem',
    description: 'Teď upozorňuje, že jde o ukázky. Až vložíte skutečné reference, smažte ji.',
  }),
  items: fields.array(
    fields.object(
      {
        quote: rich('Co klient řekl', 'Jedna až tři věty, bez uvozovek.'),
        name: fields.text({ label: 'Jméno', validation: required }),
        role: fields.text({ label: 'Firma nebo role', description: 'Nepovinné.' }),
      },
      { layout: [12, 6, 6] }
    ),
    {
      label: 'Reference',
      description: 'Nejlépe vypadají tři.',
      itemLabel: (props) => [props.fields.name.value, props.fields.role.value].filter(Boolean).join(', ') || 'Nová reference',
    }
  ),
});

const pricingSchema = (home: string) => ({
  help: guide('Balíčky a ceny. Kliknutím na balíček ho upravíte, tažením změníte pořadí.', `${home}#pricing`),
  title: sectionTitle(),
  plans: fields.array(
    fields.object(
      {
        name: fields.text({ label: 'Název balíčku', validation: required }),
        price: fields.text({ label: 'Cena', description: 'Třeba „od 12 000 Kč“ nebo „Na dotaz“.' }),
        text: rich('Co obsahuje', 'Jedna až dvě věty.'),
      },
      { layout: [7, 5, 12] }
    ),
    {
      label: 'Balíčky',
      itemLabel: (props) => [props.fields.name.value, props.fields.price.value].filter(Boolean).join(' – ') || 'Nový balíček',
    }
  ),
  note: rich('Poznámka pod ceníkem', 'Nepovinné. Třeba na čem závisí konečná cena.'),
});

const faqSchema = (home: string) => ({
  help: guide('Otázky, na které se zákazníci ptají nejčastěji. Na webu se odpověď rozbalí kliknutím.', `${home}#faq`),
  title: sectionTitle(),
  items: fields.array(
    fields.object({
      question: fields.text({ label: 'Otázka', validation: required }),
      answer: rich('Odpověď', 'Začněte rovnou odpovědí, stačí dvě až tři věty.'),
    }),
    { label: 'Otázky a odpovědi', itemLabel: (props) => props.fields.question.value || 'Nová otázka' }
  ),
});

const contactSchema = (home: string) => ({
  help: guide('E-mail a telefon, na které se vám zákazníci ozvou. Údaje uvidí každý návštěvník.', `${home}#contact`),
  title: fields.text({ label: 'Velký nadpis', validation: required }),
  text: rich('Text pod nadpisem'),
  contactGroup: group('Kontaktní údaje'),
  email: fields.text({
    label: 'E-mail',
    validation: { pattern: { regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Zadejte celý e-mail, třeba jmeno@firma.cz.' } },
  }),
  phone: fields.text({ label: 'Telefon', description: 'Nepovinné. Prázdný se na webu nezobrazí.' }),
  buttonLabel: fields.text({ label: 'Text tlačítka', description: 'Tlačítko otevře nový e-mail.', validation: required }),
});

// Jedna stránka v administraci = jedna sekce webu. Soubory: src/content/<jazyk>/<sekce>.json
const sections = (code: Code, tag: string, home: string) => {
  const section = (name: string, file: string, anchor = '') => ({
    label: `${name} (${tag})`,
    path: `src/content/${code}/${file}`,
    format: { data: 'json' as const },
    previewUrl: `${home}${anchor}`,
  });
  return {
    [`${code}Hero`]: singleton({ ...section('Úvod', 'hero'), schema: heroSchema(code, home) }),
    [`${code}Work`]: singleton({ ...section('Vybrané práce', 'work', '#work'), schema: workSchema(code, home) }),
    [`${code}References`]: singleton({ ...section('Reference', 'references', '#references'), schema: referencesSchema(home) }),
    [`${code}Pricing`]: singleton({ ...section('Ceník', 'pricing', '#pricing'), schema: pricingSchema(home) }),
    [`${code}Faq`]: singleton({ ...section('Časté dotazy', 'faq', '#faq'), schema: faqSchema(home) }),
    [`${code}Contact`]: singleton({ ...section('Kontakt', 'contact', '#contact'), schema: contactSchema(home) }),
    [`${code}Settings`]: singleton({ ...section('Název firmy a Google', 'settings'), schema: settingsSchema(home) }),
  };
};

// Pořadí v menu je stejné jako pořadí sekcí na webu.
const order = (code: Code) =>
  ['Hero', 'Work', 'References', 'Pricing', 'Faq', 'Contact', 'Settings'].map((name) => `${code}${name}`);

export default config({
  storage: { kind: 'github', repo: 'cubajastk-hue/keystatic1' },
  locale: 'cs-CZ',
  ui: {
    brand: { name: 'Umber Studio', mark: BrandMark },
    navigation: {
      'Český web': order('cs'),
      'Anglický web': order('en'),
    },
  },
  singletons: {
    ...sections('cs', 'CZ', '/cs/'),
    ...sections('en', 'EN', '/'),
  },
});
