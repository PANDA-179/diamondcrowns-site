export const PIECES = {
  vow: {
    id: 'vow',
    name: 'Vow',
    kind: 'Swag tiara parure',
    line: 'Scalloped arches over a necklace that follows the same line.',
    copy: 'The full set: a tiara with seven scalloped arches, a necklace with marquise drops, and matching earrings. Photographed on the black tray it is delivered in.',
    specs: [
      ['Set', 'Tiara, necklace, earrings'],
      ['Stone', 'Clear crystal'],
      ['Setting', 'Gold tone']
    ],
    images: [
      { src: 'assets/img/vow-1.jpg', alt: 'A crystal tiara, necklace and earrings set out on a black tray against red velvet' },
      { src: 'assets/img/vow-2.jpg', alt: 'The Vow tiara close up, scalloped arches of crystal above a black display head' }
    ]
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Court',
    kind: 'Emerald parure',
    line: 'A touch of emerald. A statement of elegance.',
    copy: 'Green stones set between clear crystal flowers, dropped low over the collarbone and repeated in the earrings. The green reads darker in the evening light.',
    specs: [
      ['Set', 'Necklace, earrings'],
      ['Stone', 'Emerald, clear crystal'],
      ['Setting', 'Gold tone']
    ],
    images: [
      { src: 'assets/img/emerald-1.jpg', alt: 'An emerald and crystal necklace with matching earrings on a black display' },
      { src: 'assets/img/emerald-2.jpg', alt: 'Close view of the emerald necklace, green stones hanging between clear crystal flowers' },
      { src: 'assets/img/emerald-3.jpg', alt: 'The emerald necklace from above, with one earring beside it' }
    ]
  },
  celeste: {
    id: 'celeste',
    name: 'Celeste',
    kind: 'Starburst crown',
    line: 'A celestial statement, crafted for the bride who was born to shine.',
    copy: 'A gold tone band with starbursts and marquise stones standing on fine rays. It sits low on the head, so the stars read from the front of the room.',
    specs: [
      ['Set', 'Crown'],
      ['Stone', 'Clear crystal'],
      ['Setting', 'Gold tone']
    ],
    images: [
      { src: 'assets/img/celeste-1.jpg', alt: 'A gold tone starburst crown resting on red velvet' },
      { src: 'assets/img/celeste-2.jpg', alt: 'The starburst crown inside its black presentation box' }
    ]
  },
  line: {
    id: 'line',
    name: 'Line',
    kind: 'Crystal line parure',
    line: 'Made to be noticed, never to be overlooked.',
    copy: 'One clean line of crystal around the neck, repeated in the earrings, ring and bracelet. The set for a bride who wants the dress to do the talking.',
    specs: [
      ['Set', 'Necklace, earrings, ring, bracelet'],
      ['Stone', 'Clear crystal'],
      ['Setting', 'Gold tone']
    ],
    images: [
      { src: 'assets/img/line-2.jpg', alt: 'A crystal necklace, earrings, ring and bracelet laid out in a black display box' },
      { src: 'assets/img/line-1.jpg', alt: 'The crystal necklace on a black display head' },
      { src: 'assets/img/line-3.jpg', alt: 'The crystal necklace with one earring beside it on a black tray' }
    ]
  },
  sovereign: {
    id: 'sovereign',
    name: 'Sovereign',
    kind: 'Dome crown parure',
    line: "Some pieces don't need to compete for attention. They simply own it.",
    copy: 'A low dome of pavé crystal over a matching necklace and earrings. Wide enough to hold the veil, quiet enough to wear with anything.',
    specs: [
      ['Set', 'Crown, necklace, earrings'],
      ['Stone', 'Pavé clear crystal'],
      ['Setting', 'Gold tone']
    ],
    images: [
      { src: 'assets/img/sovereign-1.jpg', alt: 'A pavé crystal dome crown above a necklace and earrings on red velvet' }
    ]
  }
};

const KEY = 'dc-tray';

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id) => typeof id === 'string' && PIECES[id]);
  } catch (err) {
    return [];
  }
}

function write(ids) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch (err) {
    /* storage full or blocked, the tray still works for this visit */
  }
}

let ids = read();
const listeners = new Set();

function emit() {
  write(ids);
  listeners.forEach((fn) => fn(ids.slice()));
}

export const tray = {
  all() {
    return ids.slice();
  },
  has(id) {
    return ids.includes(id);
  },
  add(id) {
    if (!PIECES[id] || ids.includes(id)) return false;
    ids = ids.concat(id);
    emit();
    return true;
  },
  remove(id) {
    if (!ids.includes(id)) return false;
    ids = ids.filter((x) => x !== id);
    emit();
    return true;
  },
  clear() {
    ids = [];
    emit();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
};

export function buildMessage({ name, piece, date, time, note, design } = {}) {
  const chosen = ids.map((id) => PIECES[id]);
  if (piece && PIECES[piece] && !chosen.some((p) => p.id === piece)) {
    chosen.push(PIECES[piece]);
  }
  const lines = ['Hello Diamond Crowns,'];
  lines.push('');
  if (name) lines.push('My name is ' + name + '.');
  if (chosen.length) {
    lines.push(chosen.length > 1 ? 'I would like to see these pieces:' : 'I would like to see this piece:');
    chosen.forEach((p) => lines.push('- ' + p.name + ', ' + p.kind.toLowerCase()));
  } else if (!design) {
    lines.push('I would like to see the collection.');
  }
  if (design) {
    lines.push(chosen.length ? '' : 'I composed a crown in the atelier:');
    if (chosen.length) lines.push('I also composed a crown in the atelier:');
    lines.push(design.summary);
    if (design.link) lines.push(design.link);
  }
  if (date) {
    const when = formatDate(date);
    const slot = time ? ' in the ' + time : '';
    if (when) lines.push('Could we meet on ' + when + slot + '?');
  }
  if (note) {
    lines.push('');
    lines.push(note);
  }
  lines.push('');
  lines.push('Thank you.');
  return lines.join('\n');
}

function formatDate(value) {
  const parts = String(value).split('-');
  if (parts.length !== 3) return '';
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

// The crown composed in the atelier, kept so the fitting form can mention it.
const DKEY = 'dc-design';
let design = null;
try {
  const raw = sessionStorage.getItem(DKEY);
  if (raw) {
    const d = JSON.parse(raw);
    if (d && typeof d.summary === 'string' && d.summary.length < 400) design = { summary: d.summary, link: typeof d.link === 'string' ? d.link : '' };
  }
} catch (err) {
  design = null;
}
const dListeners = new Set();
export const savedDesign = {
  get() {
    return design;
  },
  set(d) {
    design = d;
    try {
      if (d) sessionStorage.setItem(DKEY, JSON.stringify(d));
      else sessionStorage.removeItem(DKEY);
    } catch (err) {
      /* fine for this visit */
    }
    dListeners.forEach((fn) => fn(design));
  },
  subscribe(fn) {
    dListeners.add(fn);
    return () => dListeners.delete(fn);
  }
};

// The court: the name and rank the visitor is crowned under, shared by the crowning and the letters.
const CKEY = 'dc-court';
const RANKS = ['queen', 'princess', 'king', 'prince', 'none'];
let courtState = { name: '', rank: 'queen' };
try {
  const c = JSON.parse(sessionStorage.getItem(CKEY) || 'null');
  if (c && typeof c.name === 'string') courtState = { name: c.name.slice(0, 24), rank: RANKS.includes(c.rank) ? c.rank : 'queen' };
} catch (err) {
  /* start fresh */
}
const cListeners = new Set();
export const court = {
  get() {
    return courtState;
  },
  set(patch) {
    const next = { ...courtState, ...patch };
    next.name = String(next.name || '').slice(0, 24);
    if (!RANKS.includes(next.rank)) next.rank = 'queen';
    courtState = next;
    try {
      sessionStorage.setItem(CKEY, JSON.stringify(courtState));
    } catch (err) {
      /* fine for this visit */
    }
    cListeners.forEach((fn) => fn(courtState));
  },
  subscribe(fn) {
    cListeners.add(fn);
    return () => cListeners.delete(fn);
  }
};
