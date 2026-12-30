import { createReader } from '@keystatic/core/reader';
import Markdoc from '@markdoc/markdoc';
import keystaticConfig from '../../keystatic.config';
import enDefaults from './defaults-en.json';
import csDefaults from './defaults-cs.json';

// Všechny texty jsou vyplněné v administraci, takže smazaný text zůstane smazaný.
// Na true se místo prázdného textu ukáže vzorový z defaults-en.json / defaults-cs.json.
const USE_FALLBACK_TEXT = false;

const reader = createReader(process.cwd(), keystaticConfig);

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const plainToHtml = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p>${escapeHtml(part)}</p>`)
    .join('');

const isEmpty = (html: string) =>
  html.replace(/<[^>]*>/g, '').trim() === '' && !/<(img|hr|table)/i.test(html);

// Převede pole z editoru (Markdoc) na HTML. Zvládne i obyčejný text.
async function richToHtml(field: unknown, fallback?: string): Promise<string> {
  let html = '';
  try {
    const resolved: any = typeof field === 'function' ? await (field as () => Promise<unknown>)() : field;
    if (typeof resolved === 'string') {
      html = plainToHtml(resolved);
    } else {
      const node = resolved?.node ?? resolved;
      if (node && Array.isArray(node.children) && node.children.length > 0) {
        html = Markdoc.renderers
          .html(Markdoc.transform(node))
          .replace(/^\s*<article>/, '')
          .replace(/<\/article>\s*$/, '');
      }
    }
  } catch {
    html = '';
  }
  if (isEmpty(html)) html = USE_FALLBACK_TEXT && fallback ? plainToHtml(fallback) : '';
  return html;
}

async function readSection(lang: 'en' | 'cs', name: string): Promise<any> {
  try {
    return await (reader.singletons as any)[`${lang}${name}`].read();
  } catch {
    return null;
  }
}

export async function loadSite(
  lang: 'en' | 'cs',
  // Živý náhled v editoru sem dává vlastní čtení s neuloženým obsahem.
  read: (name: string) => Promise<any> = (name) => readSection(lang, name)
) {
  const defaults: any = lang === 'cs' ? csDefaults : enDefaults;

  const [settings, heroData, workData, referencesData, pricingData, faqData, contactData] = await Promise.all(
    ['Settings', 'Hero', 'Work', 'References', 'Pricing', 'Faq', 'Contact'].map((name) => read(name))
  );

  const d: any = {
    brand: settings?.brand || defaults.brand,
    meta: settings?.meta ?? defaults.meta,
    hero: heroData ?? defaults.hero,
    work: workData ?? defaults.work,
    references: referencesData ?? defaults.references,
    pricing: pricingData ?? defaults.pricing,
    faq: faqData ?? defaults.faq,
    contact: contactData ?? defaults.contact,
  };

  const workItems: any[] = d.work?.items ?? [];
  const referenceItems: any[] = d.references?.items ?? [];
  const plans: any[] = d.pricing?.plans ?? [];
  const faqItems: any[] = d.faq?.items ?? [];

  return {
    ...d,
    hero: {
      ...d.hero,
      introHtml: await richToHtml(d.hero?.intro, defaults.hero?.intro),
    },
    work: {
      ...d.work,
      items: await Promise.all(
        workItems.map(async (item, i) => ({
          ...item,
          descriptionHtml: await richToHtml(item.description, defaults.work?.items?.[i]?.description),
        }))
      ),
      introHtml: await richToHtml(d.work?.intro, defaults.work?.intro),
    },
    references: {
      ...d.references,
      items: await Promise.all(
        referenceItems.map(async (item, i) => ({
          ...item,
          quoteHtml: await richToHtml(item.quote, defaults.references?.items?.[i]?.quote),
        }))
      ),
    },
    pricing: {
      ...d.pricing,
      noteHtml: await richToHtml(d.pricing?.note, defaults.pricing?.note),
      plans: await Promise.all(
        plans.map(async (plan, i) => ({
          ...plan,
          textHtml: await richToHtml(plan.text, defaults.pricing?.plans?.[i]?.text),
        }))
      ),
    },
    faq: {
      ...d.faq,
      items: await Promise.all(
        faqItems.map(async (item, i) => ({
          ...item,
          answerHtml: await richToHtml(item.answer, defaults.faq?.items?.[i]?.answer),
        }))
      ),
    },
    contact: {
      ...d.contact,
      textHtml: await richToHtml(d.contact?.text, defaults.contact?.text),
    },
  };
}
