import { PIECES, tray, buildMessage, savedDesign } from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* theme */
const root = document.documentElement;
const themeBtn = $('#themeBtn');

function paintTheme() {
  const dark = root.dataset.theme !== 'light';
  themeBtn.setAttribute('aria-pressed', String(!dark));
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0b0406' : '#f4ede4');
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
const revealTargets = $$('.sec-head, .vitrine__body, .interlude, .studio, .mirror__copy, .mirror__glass, .craft__grid > *, .fitting__head, .card');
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
    { rootMargin: '0px 0px -10% 0px', threshold: 0 }
  );
  revealTargets.forEach((el) => io.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add('in'));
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
    trayBody.replaceChildren();
    const p = document.createElement('p');
    p.className = 'tray-empty';
    p.textContent = 'Nothing in the tray yet. Add a piece from the collection and it will wait here.';
    trayBody.appendChild(p);
    trayToFit.disabled = true;
    trayClear.hidden = true;
    return;
  }
  trayBody.replaceChildren();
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

trayClear.addEventListener('click', () => tray.clear());

trayToFit.addEventListener('click', () => {
  const first = tray.all()[0];
  if (first && PIECES[first]) $('#fitPiece').value = first;
  trayDialog.close();
  goTo('#fitting');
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
  pieceSpecs.replaceChildren();
  piece.specs.forEach(([term, value]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    dd.textContent = value;
    row.append(dt, dd);
    pieceSpecs.appendChild(row);
  });
  pieceGallery.replaceChildren();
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

pieceAdd.addEventListener('click', () => {
  if (!currentPiece) return;
  tray.add(currentPiece);
  pieceAdd.textContent = 'In your tray';
  syncVitrine();
});

$('#pieceFit').addEventListener('click', () => {
  if (currentPiece) $('#fitPiece').value = currentPiece;
  pieceDialog.close();
});

/* collection vitrine: the list on the left lights the photo on the right */
const vitrineItems = $$('.vit');
const photos = $('#vitrinePhotos');
const vitrineLine = $('#vitrineLine');
const vitrineAdd = $('#vitrineAdd');
let shown = 'vow';
Object.values(PIECES).forEach((piece) => {
  const img = document.createElement('img');
  img.src = piece.images[0].src;
  img.alt = piece.images[0].alt;
  img.width = 738;
  img.height = 982;
  img.loading = 'lazy';
  img.dataset.piece = piece.id;
  photos.appendChild(img);
});
function syncVitrine() {
  vitrineAdd.textContent = tray.has(shown) ? 'In your tray' : 'Add to tray';
}
function showPiece(id) {
  if (!PIECES[id]) return;
  shown = id;
  vitrineItems.forEach((li) => li.classList.toggle('is-on', li.dataset.piece === id));
  $$('img', photos).forEach((img) => img.classList.toggle('is-on', img.dataset.piece === id));
  vitrineLine.textContent = PIECES[id].line;
  syncVitrine();
}
vitrineItems.forEach((li) => {
  const id = li.dataset.piece;
  li.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') showPiece(id);
  });
  $('button', li).addEventListener('focus', () => showPiece(id));
  $('button', li).addEventListener('click', () => openPiece(id));
});
$('#vitrineOpen').addEventListener('click', () => openPiece(shown));
vitrineAdd.addEventListener('click', () => {
  if (!tray.add(shown)) trayDialog.showModal();
  syncVitrine();
});
tray.subscribe(syncVitrine);
showPiece('vow');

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

// tomorrow in local time (toISOString is UTC and can land a day off)
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const pad = (n) => String(n).padStart(2, '0');
dateInput.min = tomorrow.getFullYear() + '-' + pad(tomorrow.getMonth() + 1) + '-' + pad(tomorrow.getDate());

const designChip = $('#designChip');
function paintDesign(d) {
  designChip.hidden = !d;
  $('#designChipText').textContent = d ? d.summary : '';
}
savedDesign.subscribe(paintDesign);
paintDesign(savedDesign.get());
$('#designChipRemove').addEventListener('click', () => savedDesign.set(null));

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
  } else if (date.value < dateInput.min) {
    setError(date, 'Pick a day from tomorrow on.');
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
    note: $('#fitNote').value.trim(),
    design: savedDesign.get()
  });
  fitResultText.textContent = message;
  fitResult.hidden = false;
  form.hidden = true;
  fitResult.scrollIntoView({ behavior: smooth(), block: 'nearest' });
  copyBtn.focus({ preventScroll: true });
});

$('#editMsg').addEventListener('click', () => {
  fitResult.hidden = true;
  form.hidden = false;
  $('#fitName').focus();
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

/* helpers */
function smooth() {
  return reduceMotion.matches ? 'auto' : 'smooth';
}
function goTo(sel) {
  const el = $(sel);
  if (el) el.scrollIntoView({ behavior: smooth(), block: 'start' });
}

/* 3D: the hero crown, the atelier and the mirror load once the page is usable */
function webgl() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2'));
  } catch (err) {
    return false;
  }
}
const has3d = webgl();
if (!has3d) document.body.classList.add('no-3d');

function whenNear(el, fn, margin = '400px') {
  if (!el) return;
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        fn();
      }
    },
    { rootMargin: margin }
  );
  io.observe(el);
}

if (has3d) {
  whenNear(
    $('#heroStage'),
    () =>
      import('./hero.js')
        .then((m) => m.startHero({ host: $('#heroStage'), caption: $('#heroCaption'), reduce: reduceMotion.matches }))
        .catch((err) => {
          console.warn(err);
          document.body.classList.add('no-3d');
        }),
    '0px'
  );
  whenNear($('#atelier'), () =>
    import('./atelier.js')
      .then((m) => m.startAtelier({ reduce: reduceMotion.matches, goTo }))
      .catch((err) => {
        console.warn(err);
        document.body.classList.add('no-3d');
      })
  );
}
whenNear($('#mirror'), () => import('./mirror.js').then((m) => m.startMirror({ goTo, has3d })));
