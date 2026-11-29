// The opening crown: a Vow-style swag tiara on velvet, lit by a studio the cursor turns.
import { createStage } from './stage.js';
import { DEFAULTS } from './crown.js';

export function startHero({ host, caption, reduce }) {
  const stage = createStage(host, {
    swing: 0.32,
    light: 'atelier',
    reduce,
    margin: 1.04,
    // centred above the headline, like a crown carried in procession
    shift: (w, h) => ({ x: 0, y: h > w ? 0.24 : 0.16 })
  });
  const crown = stage.setCrown({ ...DEFAULTS, motif: 'swag', height: 6.5 });
  stage.setTheme(true); // the procession is always in the vault
  if (caption) caption.textContent = crown.count + ' stones, rendered live. Move to turn the light.';
  requestAnimationFrame(() => host.classList.add('is-live'));
  return stage;
}
