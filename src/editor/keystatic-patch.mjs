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

// Napojení psaní do stránky (src/editor/preview.ts). Formulář mu při každé změně předá svůj obsah
// jako soubory a dostane od něj zpátky soubory s tím, co člověk napsal do stránky.
const formStart = 'function SingletonPageInner(props) {\n';
const formHook = `  useEffect(() => {
    if (!globalThis.__nahled) return;
    try {
      const entry = props.config.singletons[props.singleton];
      const path = getSingletonPath(props.config, props.singleton);
      const format = getSingletonFormat(props.config, props.singleton);
      const snapshot = state => ({
        files: new Map(serializeEntryToFiles({ basePath: path, format, schema: entry.schema, slug: undefined, state }).map(file => [file.path, file.contents])),
        valid: clientSideValidateProp(schema, state, undefined)
      });
      globalThis.__nahled.show({
        name: props.singleton,
        label: entry.label,
        url: entry.previewUrl,
        path,
        ...snapshot(props.state),
        saved: props.initialState === null ? null : snapshot(props.initialState).files,
        base: props.initialFiles,
        tree: props.localTreeKey,
        status: props.updateResult,
        write: files => {
          const state = parseEntry({ dirpath: path, format, schema: entry.schema, slug: undefined }, files).initialState;
          setValueToPreviewProps(state, props.previewProps);
          return snapshot(state);
        },
        save: () => props.onUpdate(),
        reset: () => props.onReset(),
        go: name => router.push(window.location.pathname.replace(/[^/]+$/, name)),
        getDraft: name => getDraft(['singleton', name]).then(draft => draft?.files),
        setDraft: (name, files, tree) => setDraft(['singleton', name], { beforeTreeKey: tree, files, savedAt: new Date(), version: 1 }),
        delDraft: name => delDraft(['singleton', name])
      });
    } catch (error) {
      console.warn('Psaní do stránky se nenapojilo.', error);
    }
  }, [props.state, props.initialState, props.localTreeKey, props.updateResult, props.singleton, props.config]);
  useEffect(() => () => globalThis.__nahled?.hide(), []);
`;

// Vlastní úvodní obrazovka (src/editor/prehled.ts). Bez ní se ukáže původní přehled Keystaticu.
const homeStart = 'function DashboardPage(props) {\n';
const homeHook = `  const Own = globalThis.__prehled;
  if (Own) return /*#__PURE__*/jsx(Own, { items: useNavItems(), go: useRouter().push });
`;

// Jedno uložení zapíše všechny rozepsané sekce najednou. Když některou mezitím upravil
// někdo jiný, neuloží se nic, aby se jeho změny nepřepsaly.
const saveHooks = [
  ['      const additionPathToSha = new Map(', `      const othersMatch = tree => (globalThis.__nahled?.others(args.basePath) ?? []).every(other => getTreeKey(getDirectoriesForTreeKey(object(args.config.singletons[other.name].schema), getSingletonPath(args.config, other.name), undefined, getSingletonFormat(args.config, other.name)), tree) === other.tree);
      const others = globalThis.__nahled?.others(args.basePath) ?? [];
      if (others.length && !othersMatch(unscopedTree)) throw new Error('Některou z rozepsaných sekcí mezitím upravil někdo jiný. Obnovte stránku, otevřete tu sekci v nabídce vlevo a zkontrolujte ji.');
      for (const other of others) for (const [path, contents] of other.files) additions.push({ path: pathPrefix + path, contents });
      const additionPathToSha = new Map(`],
  ['      for (const file of additions) {\n        filesToDelete.delete(file.path);', `      for (const other of others) for (const path of other.base) filesToDelete.add(pathPrefix + path);
      for (const file of additions) {
        filesToDelete.delete(file.path);`],
  ['if (treeKey === expectedTreeKey) {', 'if (treeKey === expectedTreeKey && othersMatch(tree.tree)) {'],
];

// Při přechodu mezi sekcemi ve stránce by hláška o obnovených změnách vyskakovala pořád dokola.
const draftMessage = 'if (draft && state === draft.state) {';

const patch = (code) => {
  code = code.replace(formStart, (start) => start + formHook);
  code = code.replace(homeStart, (start) => start + homeHook);
  if (saveHooks.every(([from]) => code.split(from).length === 2)) {
    for (const [from, to] of saveHooks) code = code.replace(from, () => to);
  }
  code = code.replace(draftMessage, 'if (draft && state === draft.state && !(globalThis.__nahled && localTreeKey === draft.treeKey)) {');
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
    if (file.endsWith('keystatic-core-ui.js')) {
      const missing = [formStart, homeStart, ...saveHooks.map(([from]) => from)].filter((from) => code.split(from).length !== 2);
      if (missing.length) this.warn(`Psaní do stránky se nenapojilo celé, Keystatic změnil: ${missing.join(' | ')}`);
    }
    return { code: patch(code), map: null };
  },
});
