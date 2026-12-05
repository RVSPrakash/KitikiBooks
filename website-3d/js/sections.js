/* Kitiki 3D — the home-page sections that mirror the classic store: Telugu & English, Top 10, surprise windows, regions,
   bundles, pocket money, writers. Everything is drawn with real CSS 3D (books with cover, spine, pages), no WebGL needed. */

/* Telugu first aksharam (శ్రీశ్రీ → శ్రీ), same as the classic store's initial(). */
export const initial = n => {
  const t = [...String(n || '').replace(/[^ఀ-౿]/g, '')];
  if (!t.length) return [...String(n || '?').trim()][0] || '?';
  const cons = c => /[క-హౘ-ౚ]/.test(c), mark = c => /[ఀ-ఄ఼ా-ౌౕౖౢౣ]/.test(c);
  let i = 1;
  while (t[i] === '్' && cons(t[i + 1] || '')) i += 2;
  while (i < t.length && mark(t[i])) i++;
  return t.slice(0, i).join('');
};

/* Cover palette (website genCover) → spine colour that matches each cover. */
const PAL = ['#1F6B57', '#B83227', '#7B4B2A', '#E8A317', '#0F4537', '#2F3A6B', '#5B2A4C', '#2A7F86', '#C4622D'];
export const spineOf = b => PAL[(b.id * 7) % PAL.length];
export const AUTHOR_COLORS = ['#C4622D', '#B83227', '#5B2A4C', '#7B4B2A', '#1F6B57', '#2F3A6B', '#2A7F86', '#E8A317'];

/**
 * A real CSS 3D book: front cover, spine (with the title), page block, top, back.
 * Faces are listed back-to-front so engines that flatten 3D still paint the cover on top.
 */
export function book3d(b, { esc, title, cover, cls = '', w = 132 } = {}) {
  const h = Math.round(w * 1.5), d = Math.max(16, Math.round(w * 0.17));
  return `<span class="b3d ${cls}" style="--w:${w}px;--h:${h}px;--d:${d}px;--sp:${spineOf(b)}" data-open="${b.id}" role="button" tabindex="0" aria-label="${esc(title)}">
    <span class="b3d-in">
      <span class="b3d-back"></span>
      <span class="b3d-top"></span>
      <span class="b3d-pages"></span>
      <span class="b3d-spine"><i>${esc(title)}</i></span>
      <img class="b3d-front" src="${esc(cover)}" alt="" loading="lazy">
    </span>
  </span>`;
}
