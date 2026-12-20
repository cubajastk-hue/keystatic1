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
    languageNav: 'Language',
    visit: 'Visit the website',
    placeholder: 'Image placeholder',
    quoteOpen: '“',
    quoteClose: '”',
    nav: { work: 'Work', references: 'References', pricing: 'Pricing', faq: 'FAQ', contact: 'Contact' },
  },
  cs: {
    lang: 'cs',
    skip: 'Přeskočit na obsah',
    mainNav: 'Hlavní nabídka',
    languageNav: 'Jazyk',
    visit: 'Otevřít web',
    placeholder: 'Zástupný obrázek',
    quoteOpen: '„',
    quoteClose: '“',
    nav: { work: 'Ukázky', references: 'Reference', pricing: 'Ceník', faq: 'Časté dotazy', contact: 'Kontakt' },
  },
} as const;
