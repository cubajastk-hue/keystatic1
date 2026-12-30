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
  'Add item': 'Přidat položku',
  'Choose file': 'Vybrat soubor',
  'Copy entry': 'Kopírovat obsah',
  'Paste entry': 'Vložit obsah',
  'View on GitHub': 'Zobrazit na GitHubu',
  'Log in with GitHub': 'Přihlásit se přes GitHub',
  'Log out': 'Odhlásit se',
};

const phrases = [
  ["label: 'Bold'", "label: 'Tučně'"],
  ["label: 'Italic'", "label: 'Kurzíva'"],
  ["label: 'Clear formatting'", "label: 'Zrušit formátování'"],
  ["label: 'Bullet list'", "label: 'Odrážky'"],
  ["label: 'Numbered list'", "label: 'Číslovaný seznam'"],
  ['Start writing or press "/" for commands…', 'Sem napište text…'],
  ['"Restored draft from "', '"Obnovili jsme neuložené změny. Poslední úprava "'],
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

// Napojení živého náhledu (src/editor/preview.ts): formulář mu při každé změně předá
// soubory, které by se právě teď uložily.
const formStart = 'function SingletonPageInner(props) {\n';
const previewHook = `  useEffect(() => {
    const entry = props.config.singletons[props.singleton];
    globalThis.__nahled?.show({
      name: props.singleton,
      url: entry.previewUrl,
      files: () => serializeEntryToFiles({
        basePath: getSingletonPath(props.config, props.singleton),
        format: getSingletonFormat(props.config, props.singleton),
        schema: entry.schema,
        slug: undefined,
        state: props.state
      })
    });
  }, [props.state, props.singleton, props.config]);
  useEffect(() => () => globalThis.__nahled?.hide(), []);
`;

const patch = (code) => {
  code = code.replace(formStart, (start) => start + previewHook);
  for (const [en, cs] of Object.entries(exact)) {
    code = code.replaceAll(`children: "${en}"`, `children: "${cs}"`).replaceAll(`label: "${en}"`, `label: "${cs}"`);
  }
  for (const [from, to] of phrases) code = code.replaceAll(from, to);
  return code;
};

const files = /[\\/]@keystatic[\\/]core[\\/]dist[\\/][^\\/]+\.js$/;

export const keystaticPatch = () => ({
  name: 'keystatic-patch',
  config: () => ({
    // Vývojový server balíčky předem zpracuje přes esbuild, proto stejná úprava i tam.
    optimizeDeps: {
      esbuildOptions: {
        plugins: [{
          name: 'keystatic-patch',
          setup(build) {
            build.onLoad({ filter: files }, async ({ path }) => ({
              contents: patch(await readFile(path, 'utf8')),
              loader: 'js',
            }));
          },
        }],
      },
    },
  }),
  transform(code, id) {
    const file = id.split('?')[0];
    if (!files.test(file)) return;
    if (file.endsWith('keystatic-core-ui.js') && !code.includes(formStart)) {
      this.warn('Živý náhled se nenapojil: Keystatic změnil SingletonPageInner. Formulář a ukládání fungují dál.');
    }
    return { code: patch(code), map: null };
  },
});
