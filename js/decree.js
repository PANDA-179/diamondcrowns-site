// VI. Letters patent: the crown set down in writing, under a seal made from the visitor's initials.
import { court, savedDesign } from './store.js';
import { sound } from './sound.js';

const $ = (s) => document.querySelector(s);
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };

function words(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
  return words(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? (n % 1000 < 100 ? ' and ' : ' ') + words(n % 1000) : '');
}
function ordinal(n) {
  const w = words(n);
  const parts = w.split('-');
  const last = parts.pop();
  const o = ORD[last] || (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th');
  return parts.concat(o).join('-');
}
export function longDate(d = new Date()) {
  const month = d.toLocaleDateString('en-GB', { month: 'long' });
  return 'Given this ' + ordinal(d.getDate()) + ' day of ' + month + ', in the year ' + words(d.getFullYear()) + '.';
}
function initials(name) {
  const bits = name.trim().split(/\s+/).filter(Boolean);
  if (!bits.length) return 'DC';
  return bits.slice(0, 2).map((b) => b[0].toUpperCase()).join('');
}

export function startDecree({ goTo, reduce }) {
  const nameEl = $('#decreeName');
  const workEl = $('#decreeWork');
  const sealEl = $('#decreeSeal');
  const status = $('#decreeStatus');
  $('#decreeDate').textContent = longDate();

  function paint(c) {
    const name = c.name.trim();
    nameEl.textContent = name || 'the bride';
    const mono = initials(name);
    $('#cypher').textContent = mono;
    $('#cypherMirror').textContent = mono;
    $('#decreeSealName').textContent = name ? name + ' and the house' : 'the house';
  }
  function paintWork(d) {
    workEl.textContent = d && d.summary ? 'a ' + d.summary.charAt(0).toLowerCase() + d.summary.slice(1).replace(/\.$/, '') : "a crown of the house's own design, to be settled at the fitting";
  }
  // the crown on the atelier's cushion wins over the one saved earlier
  document.addEventListener('dc:design', () => {
    import('./atelier.js').then((m) => paintWork(m.getDesign())).catch(() => {});
  });
  court.subscribe(paint);
  savedDesign.subscribe(paintWork);
  paint(court.get());
  paintWork(savedDesign.get());

  $('#sealBtn').addEventListener('click', () => {
    sound.play('seal');
    if (!reduce) {
      sealEl.classList.remove('is-pressed');
      void sealEl.offsetWidth;
      sealEl.classList.add('is-pressed');
    }
    status.textContent = 'Sealed with ' + initials(court.get().name) + '.';
  });

  $('#decreeSave').addEventListener('click', () => {
    const W = 1600;
    const H = 2000;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#f3ecdd';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#c9b994';
    g.lineWidth = 3;
    g.strokeRect(60, 60, W - 120, H - 120);
    g.strokeRect(84, 84, W - 168, H - 168);
    g.textAlign = 'center';
    g.fillStyle = '#4b1e5a';
    g.font = '500 84px Cinzel, serif';
    g.fillText('LETTERS PATENT', W / 2, 360);
    g.fillStyle = '#5e5246';
    g.font = 'italic 48px "EB Garamond", serif';
    g.fillText('To all to whom these presents shall come, Greeting.', W / 2, 480);
    g.fillStyle = '#3b2a1e';
    g.font = '52px "EB Garamond", serif';
    const text = 'Know ye that the Atelier of Diamond Crowns has devised for ' + nameEl.textContent + ' ' + workEl.textContent + '.';
    let line = '';
    let y = 620;
    text.split(' ').forEach((w) => {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > W - 360) {
        g.fillText(line, W / 2, y);
        line = w;
        y += 78;
      } else line = test;
    });
    if (line) g.fillText(line, W / 2, y);
    g.fillStyle = '#5e5246';
    g.font = 'italic 44px "EB Garamond", serif';
    g.fillText($('#decreeDate').textContent, W / 2, y + 130);
    g.fillStyle = '#4b1e5a';
    g.beginPath();
    g.arc(W / 2, H - 420, 150, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e9dcef';
    g.font = '130px "Pinyon Script", cursive';
    g.textBaseline = 'middle';
    g.fillText(initials(court.get().name), W / 2, H - 410);
    const a = document.createElement('a');
    a.download = 'diamond-crowns-letters-patent.png';
    a.href = c.toDataURL('image/png');
    a.click();
    status.textContent = 'The letters are saved to your device.';
  });

  $('#decreeToFit').addEventListener('click', () => {
    const name = court.get().name.trim();
    const fit = $('#fitName');
    if (name && fit && !fit.value) fit.value = name;
    goTo('#fitting');
  });
}
