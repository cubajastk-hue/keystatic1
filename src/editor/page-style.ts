// Vzhled psaní do stránky: rámečky kolem textů, tlačítka u položek a lišta. Platí jen uvnitř editoru.
export const pageStyle = `
[data-edit] { cursor: text; white-space: pre-wrap; outline: 2px dashed transparent; outline-offset: 5px; transition: outline-color 0.15s ease; }
[data-edit]:hover { outline-color: #c98a5e; }
[data-edit]:focus { outline: 3px solid #d9783a; outline-offset: 5px; }
[data-edit]:empty::before { content: attr(data-placeholder); opacity: 0.6; font-weight: 400; font-style: italic; letter-spacing: 0; }
[data-edit]:empty { min-width: 6rem; }
span[data-edit]:empty, strong[data-edit]:empty { display: inline-block; }
.hero__title[data-edit] { line-height: 1.05; }
.btn[data-edit]:hover, .btn[data-edit]:active { transform: none; }
.faq summary { cursor: default; }
.faq summary::after { display: none; }
.faq details::details-content { overflow: visible; }
.work__img { animation: none !important; }
.work__media { cursor: default; }
.work__item:hover .work__media { transform: none; }
.demo__photo { transition: none; }
[inert] { cursor: not-allowed; }

.fact, .plan, .quote, .ed-item { position: relative; }
.ed-tools, .ed-photo { position: absolute; z-index: 6; display: flex; }
.ed-tools { top: -20px; right: 0; opacity: 0; transition: opacity 0.15s ease; }
.ed-photo { left: 12px; bottom: 12px; gap: 8px; }
.demo .ed-photo { top: 12px; right: 12px; bottom: auto; left: auto; }
:is(.fact, .plan, .quote, .ed-item, .work__item):is(:hover, :focus-within) > .ed-tools { opacity: 1; }
.ed-tools button, .ed-photo button, .ed-add, .ed-bar button {
  min-width: 40px; min-height: 40px; margin: 0; padding: 0 12px;
  font: 700 15px/1 var(--font); letter-spacing: 0; color: #2b1a11; background: #fff; border: 2px solid #2b1a11; border-radius: 0; cursor: pointer;
}
.ed-tools button + button, .ed-bar button + button { border-left-width: 0; }
.ed-tools button:hover:enabled, .ed-photo button:hover, .ed-add:hover, .ed-bar button:hover { background: #f3dccb; }
.ed-tools button:disabled { color: #9a8f88; cursor: default; }
.ed-photo button { box-shadow: 0 2px 10px rgb(0 0 0 / 0.35); }
.ed-add { display: block; min-height: 48px; margin-top: 2rem; padding: 0 20px; }
.section--hero .ed-add { margin-top: 1.5rem; }
:is(.ed-tools, .ed-photo, .ed-bar) button:focus-visible, .ed-add:focus-visible { outline: 3px solid #d9783a; outline-offset: 2px; position: relative; z-index: 1; }

.ed-bar { position: absolute; z-index: 40; display: flex; box-shadow: 0 4px 18px rgb(0 0 0 / 0.35); }
.ed-bar[hidden], .ed-bar [hidden] { display: none; }
.ed-bar button[aria-pressed="true"] { color: #fff; background: #7a4526; }
.ed-bar form { display: flex; margin: 0; }
.ed-bar input { width: 17rem; min-height: 40px; padding: 0 12px; font: 400 15px/1 var(--font); color: #000; background: #fff; border: 2px solid #2b1a11; border-right-width: 0; border-radius: 0; }
.ed-bar input:focus { outline: 3px solid #d9783a; outline-offset: -3px; }
.ed-bar input[aria-invalid="true"] { background: #ffe3dc; }
`;
