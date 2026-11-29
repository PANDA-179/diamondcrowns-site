// The opening crown: a Vow-style swag tiara on velvet, lit by a studio the cursor turns.
import { createStage } from './stage.js';
import { DEFAULTS } from './crown.js';

export function startHero({ host, caption, reduce }) {
  const stage = createStage(host, {
    swing: 0.32,
    light: 'atelier',
    reduce,
    margin: 1.04,
    // beside the headline on wide screens, above it on phones
    shift: (w, h) => (w >= 900 ? { x: 0.215, y: 0.03 } : { x: 0, y: h > w ? 0.25 : 0.1 })
  });
  const crown = stage.setCrown({ ...DEFAULTS, motif: 'swag', height: 6.5 });
  stage.setTheme(document.documentElement.dataset.theme !== 'light');
  document.addEventListener('dc:theme', (e) => stage.setTheme(e.detail.dark));
  if (caption) caption.textContent = crown.count + ' stones, rendered live. Move to turn the light.';
  requestAnimationFrame(() => host.classList.add('is-live'));
  return stage;
}
