// The mirror: a photo (or the camera) with the composed crown laid on top.
// Everything happens in this canvas; no image leaves the device.
const $ = (sel) => document.querySelector(sel);

export function startMirror({ has3d }) {
  const canvas = $('#mirrorCanvas');
  const ctx = canvas.getContext('2d');
  const video = $('#mirrorVideo');
  const glass = $('#mirrorGlass');
  const empty = $('#mirrorEmpty');
  const tune = $('#mirrorTune');
  const status = $('#mirrorStatus');
  const size = $('#mirrorSize');
  const tilt = $('#mirrorTilt');
  const shot = $('#mirrorShot');
  const W = canvas.width;
  const H = canvas.height;

  let photo = null; // an image or canvas
  let stream = null;
  let crown = null; // trimmed canvas of the crown
  const pos = { x: 0.5, y: 0.24 };
  let raf = 0;

  if (!has3d) {
    status.textContent = 'The mirror needs a browser with WebGL to draw the crown.';
    $('#mirrorCam').disabled = true;
    $('label[for="mirrorFile"]').classList.add('is-disabled');
    $('#mirrorFile').disabled = true;
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) $('#mirrorCam').hidden = true;

  // --- the crown, cut out of a transparent still and trimmed to its edges
  async function refreshCrown() {
    let still = null;
    try {
      const at = await import('./atelier.js');
      still = at.getStill({ width: 1400, height: 1050, transparent: true, angle: { yaw: 0, pitch: 0.1 } });
    } catch (err) {
      still = null;
    }
    if (!still) return;
    const img = new Image();
    img.src = still;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) {
      for (let x = 0; x < c.width; x += 2) {
        if (data[(y * c.width + x) * 4 + 3] > 10) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 <= x0 || y1 <= y0) return;
    const out = document.createElement('canvas');
    out.width = x1 - x0 + 4;
    out.height = y1 - y0 + 4;
    out.getContext('2d').drawImage(c, x0 - 2, y0 - 2, out.width, out.height, 0, 0, out.width, out.height);
    crown = out;
    draw();
  }

  // --- drawing
  function cover(src, sw, sh, mirror) {
    const k = Math.max(W / sw, H / sh);
    const dw = sw * k;
    const dh = sh * k;
    ctx.save();
    if (mirror) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (stream && video.readyState >= 2) cover(video, video.videoWidth, video.videoHeight, true);
    else if (photo) cover(photo, photo.width, photo.height, false);
    else return;
    if (!crown) return;
    const w = (Number(size.value) / 100) * W;
    const h = (w * crown.height) / crown.width;
    ctx.save();
    ctx.translate(pos.x * W, pos.y * H);
    ctx.rotate((Number(tilt.value) * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = w * 0.02;
    ctx.shadowOffsetY = w * 0.012;
    ctx.drawImage(crown, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function live() {
    cancelAnimationFrame(raf);
    const tick = () => {
      draw();
      if (stream) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function ready(msg) {
    empty.hidden = true;
    tune.hidden = false;
    glass.classList.add('is-on');
    status.textContent = msg;
    if (!crown) refreshCrown();
    draw();
  }

  function stopCamera() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    shot.hidden = true;
    cancelAnimationFrame(raf);
  }

  // --- inputs
  $('#mirrorFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      status.textContent = 'That file is not a picture. Try a JPG or PNG.';
      return;
    }
    stopCamera();
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
      photo = img;
      ready('Drag the crown into place, then size and tilt it.');
    } catch (err) {
      status.textContent = 'That picture could not be opened. Try another one.';
    } finally {
      URL.revokeObjectURL(url);
      e.target.value = '';
    }
  });

  $('#mirrorCam').addEventListener('click', async () => {
    try {
      stopCamera();
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      video.srcObject = stream;
      await video.play();
      shot.hidden = false;
      ready('Line the crown up, then take the photo.');
      live();
    } catch (err) {
      stream = null;
      status.textContent = 'The camera is not available. You can add a photo instead.';
    }
  });

  shot.addEventListener('click', () => {
    if (!stream) return;
    const c = document.createElement('canvas');
    c.width = video.videoWidth;
    c.height = video.videoHeight;
    const g = c.getContext('2d');
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(video, 0, 0);
    stopCamera();
    photo = c;
    status.textContent = 'Photo taken. Adjust the crown, then save the picture.';
    draw();
  });

  [size, tilt].forEach((el) => el.addEventListener('input', draw));

  $('#mirrorSave').addEventListener('click', () => {
    draw();
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'diamond-crowns-mirror.jpg';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        status.textContent = 'Picture saved.';
      },
      'image/jpeg',
      0.92
    );
  });

  $('#mirrorReset').addEventListener('click', () => {
    stopCamera();
    photo = null;
    pos.x = 0.5;
    pos.y = 0.24;
    size.value = '70';
    tilt.value = '0';
    ctx.clearRect(0, 0, W, H);
    empty.hidden = false;
    tune.hidden = true;
    glass.classList.remove('is-on');
    status.textContent = '';
  });

  // drag the crown; the wheel sizes it
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!photo && !stream) return;
    const r = canvas.getBoundingClientRect();
    drag = { id: e.pointerId, dx: (e.clientX - r.left) / r.width - pos.x, dy: (e.clientY - r.top) / r.height - pos.y };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const r = canvas.getBoundingClientRect();
    pos.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width - drag.dx));
    pos.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height - drag.dy));
    if (!stream) draw();
  });
  const end = () => {
    drag = null;
    canvas.classList.remove('is-dragging');
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!photo && !stream) return;
      e.preventDefault();
      size.value = String(Number(size.value) - Math.sign(e.deltaY) * 3);
      draw();
    },
    { passive: false }
  );
  canvas.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
    if (!k || (!photo && !stream)) return;
    e.preventDefault();
    pos.x = Math.min(1, Math.max(0, pos.x + k[0]));
    pos.y = Math.min(1, Math.max(0, pos.y + k[1]));
    draw();
  });

  // a new design in the atelier redraws the crown here
  let pend = 0;
  document.addEventListener('dc:design', () => {
    if (!photo && !stream) {
      crown = null;
      return;
    }
    clearTimeout(pend);
    pend = setTimeout(refreshCrown, 250);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && stream) stopCamera();
  });
}
