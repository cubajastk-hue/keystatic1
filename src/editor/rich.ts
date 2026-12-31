// Převede text napsaný ve stránce na Markdoc, ve kterém ho ukládá Keystatic.
// Zná jen to, co má lišta: odstavce, tučné, kurzívu, odkazy a seznamy. Zbytek zůstane jako text.

type Run = { text: string; bold: boolean; italic: boolean; href: string };

const BLOCKS = /^(P|DIV|UL|OL|LI|H[1-6]|BLOCKQUOTE|ARTICLE|SECTION)$/;

const escape = (text: string) =>
  text.replace(/[\\`*_[\]<>~|#]/g, '\\$&').replace(/\{%/g, '{ %');

/** Povolí jen běžné odkazy. Vrátí prázdný text, když adresa nedává smysl. */
export function cleanLink(value: string) {
  const text = value.trim();
  if (!text || /\s/.test(text)) return '';
  if (/^(https?:\/\/|mailto:|tel:)./i.test(text) || /^[#/]/.test(text)) return text;
  if (/^[^@/:]+@[^@/]+\.[^@/]+$/.test(text)) return `mailto:${text}`;
  if (/^[\w-]+(\.[\w-]+)+([/?#:].*)?$/.test(text)) return `https://${text}`;
  return '';
}

function runs(nodes: Node[], bold = false, italic = false, href = ''): Run[] {
  return nodes.flatMap((node): Run[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      return [{ text: (node.nodeValue ?? '').replace(/\u200b/g, ''), bold, italic, href }];
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return [];
    const el = node as HTMLElement;
    if (el.tagName === 'BR') return [{ text: '\n', bold: false, italic: false, href: '' }];
    const link = el.tagName === 'A' ? cleanLink(el.getAttribute('href') ?? '') : '';
    return runs(
      [...el.childNodes],
      bold || /^(B|STRONG)$/.test(el.tagName),
      italic || /^(I|EM)$/.test(el.tagName),
      link || href
    );
  });
}

function inline(nodes: Node[]): string {
  const joined: Run[] = [];
  for (const run of runs(nodes)) {
    const last = joined[joined.length - 1];
    if (last && last.bold === run.bold && last.italic === run.italic && last.href === run.href) last.text += run.text;
    else if (run.text) joined.push({ ...run });
  }
  const mark = ({ text, bold, italic }: Run) => {
    // Hvězdičky musí stát těsně u textu, mezery proto patří ven.
    const [, before, body, after] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
    const sign = (bold ? '**' : '') + (italic ? '*' : '');
    return body ? before + sign + escape(body) + [...sign].reverse().join('') + after : before + after;
  };
  let out = '';
  for (let i = 0; i < joined.length; i++) {
    const { href } = joined[i];
    if (!href) { out += mark(joined[i]); continue; }
    let label = '';
    for (; i < joined.length && joined[i].href === href; i++) label += mark(joined[i]);
    i--;
    out += label.trim() ? `[${label.trim()}](<${href.replace(/[<>]/g, encodeURIComponent)}>)${/\s$/.test(label) ? ' ' : ''}` : label;
  }
  return out
    .split('\n')
    .map((line) => line.trim().replace(/^([-+=])/, '\\$1').replace(/^(\d+)([.)])(?=\s|$)/, '$1\\$2'))
    .join('\n')
    .trim()
    .replace(/\n{2,}/g, '\n\n')
    .replace(/([^\n])\n(?=[^\n])/g, '$1\\\n');
}

const isList = (node: Node) => /^(UL|OL)$/.test(node.nodeName);

function list(el: Element): string {
  const lines: string[] = [];
  let number = 0;
  for (const item of el.children) {
    // Vnořený seznam bývá i přímo v seznamu, patří k předchozí položce.
    const nested = isList(item) ? [item] : [...item.children].filter(isList);
    if (!isList(item)) {
      const text = inline([...item.childNodes].filter((node) => !isList(node))).replace(/\\?\n+/g, ' ');
      if (!text && !nested.length) continue;
      lines.push(`${el.tagName === 'OL' ? `${++number}.` : '-'} ${text}`);
    }
    for (const inner of nested) lines.push(...list(inner).split('\n').filter(Boolean).map((line) => `   ${line}`));
  }
  return lines.join('\n');
}

export function toMarkdoc(root: Element): string {
  const blocks: string[] = [];
  let loose: Node[] = [];
  const flush = () => { blocks.push(inline(loose)); loose = []; };
  for (const node of root.childNodes) {
    if (isList(node)) { flush(); blocks.push(list(node as Element)); }
    else if (BLOCKS.test(node.nodeName)) {
      flush();
      const el = node as Element;
      blocks.push([...el.children].some((child) => BLOCKS.test(child.tagName)) ? toMarkdoc(el) : inline([...el.childNodes]));
    } else loose.push(node);
  }
  flush();
  const text = blocks.map((block) => block.trim()).filter(Boolean).join('\n\n');
  return text ? `${text}\n` : '';
}
