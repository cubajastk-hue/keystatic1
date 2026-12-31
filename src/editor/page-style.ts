// Vzhled nástrojů uvnitř stránky: výběr textu, plovoucí lišta, tlačítka u položek a fotek.
// Schválně nepoužívá barvy ani písmo webu, aby bylo hned jasné, co je stránka a co editor.
export const pageStyle = `
html {
  --ed-accent: #1f6fef; --ed-glass: #16191c; --ed-raise: #2a2f35; --ed-ink: #eef1f3; --ed-dim: #a3acb4;
  --ed-font: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif;
  --ed-track: #f1f3f4; --ed-thumb: #b3bbc2; --ed-thumb-on: #7f8991;
}
html.ed-dark { --ed-track: #0f1113; --ed-thumb: #3d444b; --ed-thumb-on: #66707a; }
html::-webkit-scrollbar { width: 12px; }
html::-webkit-scrollbar-track { background: var(--ed-track); }
html::-webkit-scrollbar-thumb { min-height: 48px; background: var(--ed-thumb); border: 3px solid var(--ed-track); border-radius: 8px; }
html::-webkit-scrollbar-thumb:hover { background: var(--ed-thumb-on); }
@supports not selector(::-webkit-scrollbar) { html { scrollbar-width: thin; scrollbar-color: var(--ed-thumb) var(--ed-track); } }

[data-edit] { cursor: text; white-space: pre-wrap; border-radius: 1px; outline: 1.5px solid transparent; outline-offset: 6px; }
[data-edit]:hover { outline-color: color-mix(in srgb, var(--ed-accent) 70%, transparent); }
[data-edit]:focus { outline: 2px solid var(--ed-accent); outline-offset: 6px; }
[data-edit]:empty::before { content: attr(data-placeholder); opacity: 0.6; font-weight: 400; letter-spacing: 0; }
::highlight(ed-text) { color: #fff; background-color: #1f6fef; }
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
.ed-tools, .ed-photo, .ed-bar {
  position: absolute; z-index: 40; display: flex; align-items: center; gap: 2px; padding: 4px;
  font: 500 14px/1 var(--ed-font); letter-spacing: 0; color: var(--ed-ink); background: var(--ed-glass);
  border: 1px solid #353b42; border-radius: 12px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.28), 0 1px 3px rgb(0 0 0 / 0.3);
}
.ed-tools { top: -24px; right: 0; opacity: 0; transition: opacity 0.12s ease; }
.ed-photo { left: 12px; bottom: 12px; }
.demo .ed-photo { top: 12px; right: 12px; bottom: auto; left: auto; }
:is(.fact, .plan, .quote, .ed-item, .work__item):is(:hover, :focus-within) > .ed-tools { opacity: 1; }
.ed-tools button, .ed-photo button, .ed-bar button {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-width: 36px; height: 36px; margin: 0; padding: 0 9px;
  font: inherit; color: inherit; background: transparent; border: 0; border-radius: 8px; cursor: pointer;
}
:is(.ed-tools, .ed-photo, .ed-bar) button:hover { background: var(--ed-raise); }
:is(.ed-tools, .ed-photo, .ed-bar) button:focus-visible, .ed-add:focus-visible { outline: 2px solid #7fb0ff; outline-offset: 1px; }
.ed-tools [data-grip] { cursor: grab; touch-action: none; }
.ed-add {
  display: inline-flex; align-items: center; gap: 8px; height: 44px; margin-top: 2rem; padding: 0 18px 0 14px;
  font: 600 15px/1 var(--ed-font); letter-spacing: 0; color: var(--ed-ink); background: var(--ed-glass); border: 1px solid #353b42; border-radius: 12px; cursor: pointer;
}
.ed-add:hover { background: var(--ed-raise); }
.section--hero .ed-add { margin-top: 1.5rem; }

.ed-bar[hidden], .ed-bar [hidden], .ed-line[hidden], .ed-chip[hidden] { display: none !important; }
.ed-cmds, .ed-bar form { display: flex; align-items: center; gap: 2px; margin: 0; }
.ed-bar i { width: 1px; height: 20px; margin: 0 4px; background: #3d444b; }
.ed-bar button[aria-pressed="true"] { color: #fff; background: var(--ed-accent); }
.ed-bar input { width: 16rem; height: 36px; margin: 0 4px 0 0; padding: 0 12px; font: 400 14px/1 var(--ed-font); color: var(--ed-ink); background: #0c0e10; border: 1px solid #3d444b; border-radius: 8px; }
.ed-bar input::placeholder { color: var(--ed-dim); opacity: 1; }
.ed-bar input:focus { outline: 2px solid var(--ed-accent); outline-offset: -1px; }
.ed-bar input[aria-invalid="true"] { outline: 2px solid #ff7a70; }
.ed-bar form button[type="submit"] { padding: 0 14px; color: #fff; background: var(--ed-accent); }

.ed-size { display: none; }
@media (min-width: 1000px) {
  .work__media[data-free] { cursor: grab; touch-action: none; }
  .work__media[data-free]:hover, .work__media[data-free]:focus-within { outline: 1.5px solid var(--ed-accent); outline-offset: 4px; }
  .work__media[data-free]:focus-visible, .is-moving .work__media[data-free] { outline: 2px solid var(--ed-accent); outline-offset: 4px; }
  .work__item.is-moving { z-index: 5; transition: none; }
  .is-moving .work__media { cursor: grabbing; }
  .is-moving .ed-photo, .is-moving > .ed-tools { visibility: hidden; }
  .ed-size {
    position: absolute; z-index: 7; right: -13px; bottom: -13px; display: block; width: 26px; height: 26px; padding: 0;
    background: #fff content-box; border: 2px solid var(--ed-accent); border-radius: 50%; box-shadow: 0 2px 6px rgb(0 0 0 / 0.35);
    cursor: nwse-resize; touch-action: none; opacity: 0;
  }
  .work__media:is(:hover, :focus-within) .ed-size, .is-moving .ed-size { opacity: 1; }
  .ed-size:focus-visible { outline: 2px solid var(--ed-accent); outline-offset: 3px; }
}
.ed-line { position: absolute; z-index: 39; background: var(--ed-accent); border-radius: 2px; pointer-events: none; }
.ed-chip { position: absolute; z-index: 41; max-width: 18rem; padding: 9px 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: 600 13px/1.2 var(--ed-font); color: #fff; background: var(--ed-accent); border-radius: 8px; box-shadow: 0 6px 18px rgb(0 0 0 / 0.3); pointer-events: none; font-variant-numeric: tabular-nums; }
.is-carried { opacity: 0.35; }
html.ed-busy, html.ed-busy * { cursor: grabbing !important; user-select: none !important; }
`;
