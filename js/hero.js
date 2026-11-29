// The opening crown: a Vow-style swag tiara on velvet, lit by a studio the cursor turns.
import { createStage } from './stage.js';
import { DEFAULTS } from './crown.js';

export function startHero({ host, caption, reduce }) {
  // The crown is carried in procession above the words: it fills the space between the bar and the
  // act line, measured from the page itself, so a short laptop window or a tall phone frames it the same.
  const hero = host.parentElement;
  const act = hero.querySelector('.hero__act');
  const bar = document.querySelector('.nav');
  function topOf(el) {
    let y = 0;
    for (let n = el; n && n !== hero; n = n.offsetParent) y += n.offsetTop;
    return y;
  }
  function place(w, h) {
    if (!act || !h) return { x: 0, y: h > w ? 0.24 : 0.16 };
    const top = (bar ? bar.offsetHeight : 72) + Math.min(24, h * 0.02);
    // the crown's foot may just touch the act line, never cover it
    const foot = topOf(act) + act.offsetHeight * 0.2;
    const band = Math.min(0.62, Math.max(0.17, (foot - top) / h));
    const centre = Math.max(top + (band * h) / 2, foot - (band * h) / 2);
    return { x: 0, y: 0.5 - centre / h, band };
  }
  const stage = createStage(host, {
    swing: 0.32,
    light: 'atelier',
    reduce,
    margin: 1.04,
    shift: place
  });
  const crown = stage.setCrown({ ...DEFAULTS, motif: 'swag', height: 6.5 });
  stage.setTheme(true); // the procession is always in the vault
  if (caption) caption.textContent = crown.count + ' stones, rendered live. Move to turn the light.';
  requestAnimationFrame(() => host.classList.add('is-live'));
  // the headline settles once its fonts arrive; measure again then
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => stage.reframe());
  window.addEventListener('load', () => stage.reframe(), { once: true });
  return stage;
}
