// The atelier: a panel of choices driving the live crown, plus save, share and "bring it to the fitting".
import { createStage, LIGHTS } from './stage.js';
import { DEFAULTS, FORMS, MOTIFS, METALS, CUTS } from './crown.js';
import { STONES } from './gems.js';
import { savedDesign } from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

let stage = null;
let cfg = { ...DEFAULTS };
let light = 'atelier';
let count = 0;

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const rgb = (t) => 'rgb(' + t.map((v) => Math.round(Math.min(1, v) * 255)).join(',') + ')';
const cleanEngraving = (v) =>
  String(v || '')
    .replace(/[^\p{L}\p{N} .&'+-]/gu, '')
    .slice(0, 12);

// A still of the current crown, for the mirror. Returns a data URL or null.
export function getStill(opts) {
  return stage ? stage.snapshot(opts) : null;
}

function fromQuery() {
  const q = new URLSearchParams(location.search);
  const pick = (key, table, fallback) => (q.has(key) && Object.hasOwn(table, q.get(key)) ? q.get(key) : fallback);
  const h = Number(q.get('h'));
  cfg = {
    form: pick('f', FORMS, DEFAULTS.form),
    motif: pick('m', MOTIFS, DEFAULTS.motif),
    metal: pick('mt', METALS, DEFAULTS.metal),
    accent: pick('a', STONES, DEFAULTS.accent),
    cut: pick('c', CUTS, DEFAULTS.cut),
    height: h >= 4 && h <= 10 ? Math.round(h * 2) / 2 : DEFAULTS.height,
    engraving: cleanEngraving(q.get('e'))
  };
  light = pick('l', LIGHTS, 'atelier');
}

function link() {
  const q = new URLSearchParams({ f: cfg.form, m: cfg.motif, mt: cfg.metal, a: cfg.accent, c: cfg.cut, h: String(cfg.height), l: light });
  if (cfg.engraving) q.set('e', cfg.engraving);
  return location.origin + location.pathname + '?' + q.toString() + '#atelier';
}

export function getDesign() {
  return { cfg: { ...cfg }, light, count, summary: summary(), link: link() };
}

function summary() {
  const accent = cfg.accent === 'clear' ? 'clear crystal' : STONES[cfg.accent].label.toLowerCase();
  let s =
    FORMS[cfg.form] + ', ' + MOTIFS[cfg.motif].toLowerCase() + ', ' + METALS[cfg.metal].label.toLowerCase() +
    ', ' + accent + ' ' + CUTS[cfg.cut].toLowerCase() + ' accents, ' + cfg.height + ' cm high';
  if (cfg.engraving) s += ', engraved "' + cfg.engraving + '" inside the band';
  return s + ', about ' + count + ' stones.';
}

// --- the panel ---------------------------------------------------------------------------

function radioGroup(name, legend, table, opts = {}) {
  const fs = document.createElement('fieldset');
  fs.className = 'group' + (opts.swatch ? ' group--swatch' : '');
  const lg = document.createElement('legend');
  lg.textContent = legend;
  const out = document.createElement('span');
  out.className = 'group__value';
  lg.appendChild(out);
  fs.appendChild(lg);
  const row = document.createElement('div');
  row.className = 'chips';
  Object.entries(table).forEach(([key, val]) => {
    const label = document.createElement('label');
    label.className = opts.swatch ? 'swatch' : 'chip';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = key;
    const text = typeof val === 'string' ? val : val.label;
    label.appendChild(input);
    if (opts.swatch) {
      const dot = document.createElement('span');
      dot.className = 'swatch__dot';
      dot.style.setProperty('--c', opts.swatch(val));
      label.appendChild(dot);
      const sr = document.createElement('span');
      sr.className = 'visually-hidden';
      sr.textContent = text;
      label.appendChild(sr);
      label.title = text;
    } else {
      const span = document.createElement('span');
      span.textContent = text;
      label.appendChild(span);
    }
    row.appendChild(label);
  });
  fs.appendChild(row);
  return fs;
}

function buildPanel(host) {
  host.append(
    radioGroup('form', 'Form', FORMS),
    radioGroup('motif', 'Motif', MOTIFS),
    radioGroup('metal', 'Metal', METALS, { swatch: (m) => hex(m.color) }),
    radioGroup('accent', 'Accent stone', STONES, { swatch: (s) => rgb(s.tint) }),
    radioGroup('cut', 'Accent cut', CUTS)
  );
  const h = document.createElement('div');
  h.className = 'group group--range';
  h.innerHTML =
    '<label class="group__legend" for="atHeight">Height <output class="group__value" id="atHeightOut" for="atHeight"></output></label>' +
    '<input type="range" id="atHeight" name="height" min="4" max="10" step="0.5">';
  const e = document.createElement('div');
  e.className = 'group';
  e.innerHTML =
    '<label class="group__legend" for="atEng">Engraving <span class="group__hint">inside the band, up to 12 letters</span></label>' +
    '<input class="text-in" type="text" id="atEng" name="engraving" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Initials or a date">';
  host.append(h, e, radioGroup('light', 'Light', Object.fromEntries(Object.entries(LIGHTS).map(([k, v]) => [k, v.label]))));
}

function paintPanel(form) {
  ['form', 'motif', 'metal', 'accent', 'cut'].forEach((name) => {
    const input = $('input[name="' + name + '"][value="' + cfg[name] + '"]', form);
    if (input) input.checked = true;
  });
  const lightInput = $('input[name="light"][value="' + light + '"]', form);
  if (lightInput) lightInput.checked = true;
  $('#atHeight').value = String(cfg.height);
  $('#atEng').value = cfg.engraving;
  paintValues(form);
}

function paintValues(form) {
  $$('fieldset.group', form).forEach((fs) => {
    const checked = $('input:checked', fs);
    const out = $('.group__value', fs);
    if (!out || !checked) return;
    const label = checked.closest('label');
    out.textContent = label.classList.contains('swatch') ? label.title : '';
  });
  $('#atHeightOut').textContent = cfg.height + ' cm';
}

// --- start ---------------------------------------------------------------------------------

export function startAtelier({ reduce, goTo }) {
  const host = $('#atelierStage');
  const form = $('#atelierForm');
  const status = $('#atelierStatus');
  const countEl = $('#stoneCount');
  const note = $('#lightNote');
  fromQuery();

  stage = createStage(host, { interactive: true, swing: 0.45, light, reduce, margin: 1.08 });
  stage.setTheme(true); // the vault is always dark

  buildPanel($('#atelierGroups'));
  paintPanel(form);

  let shown = 0;
  function tweenCount(to) {
    const from = shown;
    shown = to;
    if (reduce) {
      countEl.textContent = String(to);
      return;
    }
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.max(0, Math.min(1, (now - t0) / 500));
      countEl.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function rebuild() {
    const crown = stage.setCrown(cfg);
    count = crown.count;
    tweenCount(count);
    document.dispatchEvent(new CustomEvent('dc:design'));
  }
  function relight() {
    stage.setLight(light);
    note.textContent = LIGHTS[light].note;
    document.dispatchEvent(new CustomEvent('dc:design'));
  }

  rebuild();
  relight();
  $('#atelierLoading').remove();
  host.classList.add('is-live');

  let pending = 0;
  function soon() {
    clearTimeout(pending);
    pending = setTimeout(rebuild, 90);
  }

  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'light') {
      light = t.value;
      relight();
    } else if (t.type === 'radio' && Object.hasOwn(cfg, t.name)) {
      cfg[t.name] = t.value;
      rebuild();
    }
    paintValues(form);
    status.textContent = '';
  });
  $('#atHeight').addEventListener('input', (e) => {
    cfg.height = Number(e.target.value);
    paintValues(form);
    soon();
  });
  $('#atEng').addEventListener('input', (e) => {
    const v = cleanEngraving(e.target.value);
    if (v !== e.target.value) e.target.value = v;
    cfg.engraving = v;
    soon();
  });
  $('#atEng').addEventListener('focus', () => stage.view('inside'));
  form.addEventListener('submit', (e) => e.preventDefault());

  $$('[data-view]', host).forEach((btn) =>
    btn.addEventListener('click', () => {
      stage.view(btn.dataset.view);
      $$('[data-view]', host).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    })
  );
  // the view buttons sit on the stage; keep their clicks from starting a drag
  $('.studio__views', host).addEventListener('pointerdown', (e) => e.stopPropagation());

  $('#designToFit').addEventListener('click', () => {
    savedDesign.set({ summary: summary(), link: link() });
    status.textContent = 'Added to your fitting message.';
    goTo('#fitting');
  });

  $('#designSave').addEventListener('click', () => {
    const url = stage.snapshot({ width: 2000, height: 1500 });
    const a = document.createElement('a');
    a.href = url;
    a.download = 'diamond-crowns-' + cfg.form + '-' + cfg.motif + '.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    status.textContent = 'Render saved.';
  });

  $('#designLink').addEventListener('click', async () => {
    const url = link();
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copied. It opens this exact crown.';
    } catch (err) {
      status.textContent = url;
    }
  });

  $('#designMirror').addEventListener('click', () => goTo('#mirror'));
  return stage;
}
