import { readFile } from 'node:fs/promises';

// Keystatic má část textů napevno anglicky a část českých přeložených strojově.
// Tady se při sestavení webu nahradí. Když se text v nové verzi Keystaticu změní,
// zůstane původní a nic se nerozbije.
const exact = {
  Save: 'Uložit',
  Create: 'Vytvořit',
  Done: 'Hotovo',
  Edit: 'Upravit',
  Remove: 'Odebrat',
  Reset: 'Zahodit neuložené změny',
  Unsaved: 'Neuloženo',
  Preview: 'Zobrazit na webu',
  'Edit item': 'Upravit položku',
  'Choose file': 'Vybrat soubor',
  'Copy entry': 'Kopírovat obsah',
  'Paste entry': 'Vložit obsah',
  'View on GitHub': 'Zobrazit na GitHubu',
  'Log in with GitHub': 'Přihlásit se přes GitHub',
  'Log out': 'Odhlásit se',
};

const phrases = [
  ['"Hello, ", user.name, "!"', '"Dobrý den, ", user.name'],
  ['isCreating ? "Create" : "Save"', 'isCreating ? "Vytvořit" : "Uložit"'],
  ['" is required"', '": povinné pole"'],
  ['`${label} is required`', '`${label}: povinné pole`'],
  ['`${fieldLabel} must not be empty`', '`${fieldLabel}: vyplňte prosím`'],
  ['`Přístrojová deska`', '`Přehled`'],
  ['`Jméno pobočky`', '`Název větve`'],
  ['`Současná pobočka`', '`Aktuální větev`'],
  ['`Nová pobočka`', '`Nová větev`'],
  ['`Ostatní pobočky`', '`Ostatní větve`'],
  ['`zrušení`', '`Zrušit`'],
  ['`Vymazat`', '`Smazat`'],
];

const translate = (code) => {
  for (const [en, cs] of Object.entries(exact)) {
    code = code.replaceAll(`children: "${en}"`, `children: "${cs}"`).replaceAll(`label: "${en}"`, `label: "${cs}"`);
  }
  for (const [from, to] of phrases) code = code.replaceAll(from, to);
  return code;
};

const files = /[\\/]@keystatic[\\/]core[\\/]dist[\\/][^\\/]+\.js$/;

export const czechEditor = () => ({
  name: 'czech-editor',
  config: () => ({
    // Vývojový server balíčky předem zpracuje přes esbuild, proto stejná úprava i tam.
    optimizeDeps: {
      esbuildOptions: {
        plugins: [{
          name: 'czech-editor',
          setup(build) {
            build.onLoad({ filter: files }, async ({ path }) => ({
              contents: translate(await readFile(path, 'utf8')),
              loader: 'js',
            }));
          },
        }],
      },
    },
  }),
  transform(code, id) {
    if (files.test(id.split('?')[0])) return { code: translate(code), map: null };
  },
});
