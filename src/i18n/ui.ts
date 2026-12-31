export const languages = [
  { code: 'en', label: 'EN', name: 'English', href: '/' },
  { code: 'cs', label: 'CZ', name: 'Čeština', href: '/cs/' },
] as const;

export type Lang = (typeof languages)[number]['code'];

export const ui = {
  en: {
    lang: 'en',
    skip: 'Skip to content',
    mainNav: 'Main',
    menu: 'Menu',
    languageNav: 'Language',
    visit: 'Visit the website',
    demo: {
      label: 'Try editing a sample website',
      pick: 'Sample business',
      headline: 'Headline',
      price: 'Price',
      hint: 'Sample businesses. Change the headline or price and watch the page.',
      autoPrice: '$7.50',
      firms: [
        { id: 'bakery', tab: 'Bakery', brand: 'Corner Bakery', headline: 'Fresh bread from 6 am', item: 'Sourdough loaf', price: '$6', alt: 'Round sourdough loaf on a linen cloth' },
        { id: 'florist', tab: 'Florist', brand: 'Tulip & Co.', headline: 'Tulips are in', item: 'Mixed bouquet', price: '$24', alt: 'Bouquet of colourful tulips in a glass vase' },
        { id: 'bikes', tab: 'Bike repair', brand: 'Yellow Wheel', headline: 'Ready for the ride', item: 'Full service', price: '$60', alt: 'Front wheel of a yellow bicycle against a brown wall' },
      ],
    },
    work: {
      hint: 'Grab a photo and move it.',
      move: 'Move photo',
      keys: 'Use the arrow keys to move it, Escape to put it back.',
      reset: 'Put photos back',
      x: 'Sideways',
      y: 'Up/down',
      alts: ['Loaves of bread on wooden bakery shelves', 'Buckets of red and white flowers at a flower stall', 'Rear wheel and frame of a blue bicycle'],
    },
    quoteOpen: '“',
    quoteClose: '”',
    nav: { work: 'Work', references: 'References', pricing: 'Pricing', faq: 'FAQ', contact: 'Contact' },
  },
  cs: {
    lang: 'cs',
    skip: 'Přeskočit na obsah',
    mainNav: 'Hlavní nabídka',
    menu: 'Menu',
    languageNav: 'Jazyk',
    visit: 'Otevřít web',
    demo: {
      label: 'Vyzkoušejte si úpravu ukázkového webu',
      pick: 'Ukázková firma',
      headline: 'Nadpis',
      price: 'Cena',
      hint: 'Ukázkové firmy. Přepište nadpis nebo cenu a sledujte web.',
      autoPrice: '95 Kč',
      firms: [
        { id: 'bakery', tab: 'Pekárna', brand: 'Pekárna Na Rohu', headline: 'Čerstvý chleba od šesti', item: 'Kváskový bochník', price: '89 Kč', alt: 'Kulatý kváskový bochník na plátěné utěrce' },
        { id: 'florist', tab: 'Květinářství', brand: 'Květiny Tulipán', headline: 'Tulipány jsou tady', item: 'Míchaná kytice', price: '450 Kč', alt: 'Kytice barevných tulipánů ve skleněné váze' },
        { id: 'bikes', tab: 'Servis kol', brand: 'Žluté kolo', headline: 'Kolo připravené na sezonu', item: 'Velký servis', price: '1 200 Kč', alt: 'Přední kolo žlutého bicyklu před hnědou zdí' },
      ],
    },
    work: {
      hint: 'Chytněte fotku a přesuňte ji.',
      move: 'Posunout fotku',
      keys: 'Posunete ji šipkami, klávesa Escape ji vrátí.',
      reset: 'Vrátit fotky na místo',
      x: 'Do strany',
      y: 'Nahoru/dolů',
      alts: ['Bochníky chleba v dřevěných policích pekárny', 'Kbelíky s červenými a bílými květinami ve stánku', 'Zadní kolo a rám modrého kola'],
    },
    quoteOpen: '„',
    quoteClose: '“',
    nav: { work: 'Práce', references: 'Reference', pricing: 'Ceník', faq: 'Časté dotazy', contact: 'Kontakt' },
  },
} as const;
