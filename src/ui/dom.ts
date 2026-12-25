type Kind = Node | string | number | null | undefined | false | Kind[];
type Attr = Record<string, unknown>;

/** Kleiner DOM-Helfer. Texte werden immer als Text eingesetzt, nie als HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attr: Attr = {}, ...kinder: Kind[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  setze(e, attr);
  haenge(e, kinder);
  return e;
}
export function svg(tag: string, attr: Attr = {}, ...kinder: Kind[]): SVGElement {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  setze(e, attr);
  haenge(e, kinder);
  return e;
}
function setze(e: Element, attr: Attr) {
  for (const [k, v] of Object.entries(attr)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') e.setAttribute('style', String(v));
    else if (k === 'value') (e as HTMLInputElement).value = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
}
function haenge(e: Element, kinder: Kind[]) {
  for (const k of kinder) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) haenge(e, k);
    else e.append(k instanceof Node ? k : String(k));
  }
}
export const knopf = (text: Kind, klick: () => void, klasse = 'knopf', attr: Attr = {}) =>
  h('button', { type: 'button', class: klasse, onclick: klick, ...attr }, text);
