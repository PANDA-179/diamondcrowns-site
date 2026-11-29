import { PIECES, tray, buildMessage } from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* theme */
const root = document.documentElement;
const themeBtn = $('#themeBtn');

function paintTheme() {
  const dark = root.dataset.theme !== 'light';
  themeBtn.setAttribute('aria-pressed', String(!dark));
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0a0407' : '#f6f0e8');
  document.dispatchEvent(new CustomEvent('dc:theme', { detail: { dark } }));
}

themeBtn.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  try {
    localStorage.setItem('dc-theme', next);
  } catch (err) {
    /* ignore */
  }
  paintTheme();
});

if (!root.dataset.theme) root.dataset.theme = 'dark';
paintTheme();

/* nav */
const nav = $('#nav');
const hero = $('#top');
if (hero) {
  const navWatch = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => nav.classList.toggle('is-stuck', !entry.isIntersecting));
    },
    { rootMargin: '-70px 0px 0px 0px', threshold: 0 }
  );
  navWatch.observe(hero);
}

/* reveal */
const revealTargets = $$('.section-head, .feature, .split, .tile, .detail__media, .detail__body, .atelier__body, .atelier__media, .card');
revealTargets.forEach((el) => el.classList.add('reveal'));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.08 }
  );
  revealTargets.forEach((el) => io.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add('in'));
}

/* act steps */
const steps = $$('.step');
if (steps.length && 'IntersectionObserver' in window) {
  const stepIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('is-on');
        else entry.target.classList.remove('is-on');
      });
    },
    { rootMargin: '-35% 0px -35% 0px', threshold: 0 }
  );
  steps.forEach((el) => stepIO.observe(el));
} else {
  steps.forEach((el) => el.classList.add('is-on'));
}

/* tray */
const trayBtn = $('#trayBtn');
const trayCount = $('#trayCount');
const trayDialog = $('#trayDialog');
const trayBody = $('#trayBody');
const trayToFit = $('#trayToFit');
const trayClear = $('#trayClear');

function renderTray() {
  const ids = tray.all();
  trayCount.textContent = String(ids.length);
  trayCount.classList.add('is-pop');
  window.setTimeout(() => trayCount.classList.remove('is-pop'), 320);
  if (!ids.length) {
    trayBody.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'tray-empty';
    p.textContent = 'Nothing in the tray yet. Add a piece from the collection and it will wait here.';
    trayBody.appendChild(p);
    trayToFit.disabled = true;
    trayClear.hidden = true;
    return;
  }
  trayBody.innerHTML = '';
  ids.forEach((id) => {
    const piece = PIECES[id];
    if (!piece) return;
    const row = document.createElement('div');
    row.className = 'tray-line';

    const img = document.createElement('img');
    img.src = piece.images[0].src;
    img.alt = '';
    img.width = 64;
    img.height = 80;

    const meta = document.createElement('div');
    const name = document.createElement('p');
    name.className = 'tray-line__name';
    name.textContent = piece.name;
    const kind = document.createElement('p');
    kind.className = 'tray-line__kind';
    kind.textContent = piece.kind;
    meta.append(name, kind);

    const rm = document.createElement('button');
    rm.className = 'link-btn';
    rm.type = 'button';
    rm.textContent = 'Remove';
    rm.addEventListener('click', () => tray.remove(id));

    row.append(img, meta, rm);
    trayBody.appendChild(row);
  });
  trayToFit.disabled = false;
  trayClear.hidden = false;
}

tray.subscribe(renderTray);
renderTray();

trayBtn.addEventListener('click', () => {
  trayDialog.showModal();
});

$$('[data-add]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.add;
    const added = tray.add(id);
    if (added) {
      btn.textContent = 'In your tray';
      window.setTimeout(() => {
        btn.textContent = 'Add to tray';
      }, 1800);
    } else {
      trayDialog.showModal();
    }
  });
});

trayClear.addEventListener('click', () => tray.clear());

trayToFit.addEventListener('click', () => {
  const first = tray.all()[0];
  if (first && PIECES[first]) $('#fitPiece').value = first;
  trayDialog.close();
  $('#fitting').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* piece dialog */
const pieceDialog = $('#pieceDialog');
const pieceTitle = $('#pieceTitle');
const pieceKind = $('#pieceKind');
const pieceLine = $('#pieceLine');
const pieceCopy = $('#pieceCopy');
const pieceSpecs = $('#pieceSpecs');
const pieceGallery = $('#pieceGallery');
const pieceAdd = $('#pieceAdd');
let currentPiece = null;

function openPiece(id) {
  const piece = PIECES[id];
  if (!piece) return;
  currentPiece = id;
  pieceKind.textContent = piece.kind;
  pieceTitle.textContent = piece.name;
  pieceLine.textContent = piece.line;
  pieceCopy.textContent = piece.copy;
  pieceSpecs.innerHTML = '';
  piece.specs.forEach(([term, value]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    dd.textContent = value;
    row.append(dt, dd);
    pieceSpecs.appendChild(row);
  });
  pieceGallery.innerHTML = '';
  piece.images.forEach((img) => {
    const el = document.createElement('img');
    el.src = img.src;
    el.alt = img.alt;
    el.loading = 'lazy';
    pieceGallery.appendChild(el);
  });
  pieceAdd.textContent = tray.has(id) ? 'In your tray' : 'Add to tray';
  pieceDialog.showModal();
}

$$('[data-open-piece]').forEach((btn) => {
  btn.addEventListener('click', () => openPiece(btn.dataset.openPiece));
});

pieceAdd.addEventListener('click', () => {
  if (!currentPiece) return;
  tray.add(currentPiece);
  pieceAdd.textContent = 'In your tray';
});

/* dialogs: close + light dismiss */
$$('dialog').forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  $$('[data-close]', dialog).forEach((btn) => btn.addEventListener('click', () => dialog.close()));
});

/* fitting form */
const form = $('#fitForm');
const fitResult = $('#fitResult');
const fitResultText = $('#fitResultText');
const copyBtn = $('#copyMsg');
const dateInput = $('#fitDate');

const today = new Date();
today.setDate(today.getDate() + 1);
const minDate = today.toISOString().slice(0, 10);
dateInput.min = minDate;

function setError(input, message) {
  const field = input.closest('.field');
  const error = $('[data-error-for="' + input.id + '"]', field);
  field.classList.toggle('is-error', Boolean(message));
  if (error) error.textContent = message || '';
}

['fitName', 'fitDate'].forEach((id) => {
  const input = document.getElementById(id);
  input.addEventListener('input', () => setError(input, ''));
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('#fitName');
  const date = $('#fitDate');
  let ok = true;
  if (!name.value.trim()) {
    setError(name, 'Add a name so the message has a signature.');
    ok = false;
  }
  if (!date.value) {
    setError(date, 'Pick a day, even a rough one.');
    ok = false;
  }
  if (!ok) {
    const firstError = form.querySelector('.is-error input');
    if (firstError) firstError.focus();
    return;
  }
  const message = buildMessage({
    name: name.value.trim(),
    piece: $('#fitPiece').value,
    date: date.value,
    time: $('#fitTime').value,
    note: $('#fitNote').value.trim()
  });
  fitResultText.textContent = message;
  fitResult.hidden = false;
  fitResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

copyBtn.addEventListener('click', async () => {
  const text = fitResultText.textContent || '';
  let done = false;
  try {
    await navigator.clipboard.writeText(text);
    done = true;
  } catch (err) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      done = document.execCommand('copy');
    } catch (err2) {
      done = false;
    }
    area.remove();
  }
  copyBtn.textContent = done ? 'Copied' : 'Select the text above';
  window.setTimeout(() => {
    copyBtn.textContent = 'Copy message';
  }, 2200);
});

/* 3D */
const stageEls = $$('[data-view]');
if (stageEls.length) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  import('./scene.js?v=5')
    .then((mod) => mod.start({ views: stageEls, reduce: reduce.matches }))
    .catch(() => document.body.classList.add('no-3d'));
} else {
  document.body.classList.add('no-3d');
}
