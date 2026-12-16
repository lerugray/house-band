// A 256 × 144 club. All shapes live on the same pixel grid, including the moving parts.
const W = 256,
  H = 144;
const ink = '#211326',
  gold = '#ffbc55',
  butter = '#ffedaa',
  amber = '#bc5c34';
const rose = '#ed6050',
  red = '#992f41',
  plum = '#52203e',
  ivory = '#fff1cd';
const black = '#291c32',
  steel = '#624559',
  blue = '#496394',
  mint = '#68d0ae';
const sea = '#267879',
  cream = '#ffd891',
  pink = '#ff9982';

function pens(ctx) {
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const dot = (x, y, c) => rect(x, y, 1, 1, c);
  // Rasterize sloping edges without soft outlines when the stage is enlarged.
  function line(x, y, X, Y, c, size = 1) {
    const steps = Math.max(1, Math.abs(x - X), Math.abs(y - Y));
    for (let i = 0; i <= steps; i++) {
      rect(x + ((X - x) * i) / steps, y + ((Y - y) * i) / steps, size, size, c);
    }
  }
  function oval(x, y, w, h, c) {
    for (let j = -h; j <= h; j++) {
      const half = Math.floor(w * Math.sqrt(1 - (j / (h + 0.35)) ** 2));
      rect(x - half, y + j, 2 * half + 1, 1, c);
    }
  }
  function disk(x, y, w, h, c) {
    oval(x, y, w + 1, h + 1, ink);
    oval(x, y, w, h, c);
  }
  function box(x, y, w, h, c) {
    rect(x - 1, y - 1, w + 2, h + 2, ink);
    rect(x, y, w, h, c);
  }
  function star(x, y, size, color) {
    rect(x, y - size, 1, size * 2 + 1, color);
    rect(x - size, y, size * 2 + 1, 1, color);
    if (size > 2) rect(x - 1, y - 1, 3, 3, color);
    dot(x, y, ivory);
  }
  return { rect, dot, line, oval, disk, box, star };
}

function club(ctx, light) {
  const { rect, dot, line, oval, disk, box, star } = pens(ctx);
  rect(0, 0, W, H, ink);
  const sky = ['#21182f', '#2b2042', '#382957', '#49315d', '#633763', '#894662', '#af5355'];
  sky.forEach((color, i) => rect(0, i * 10, W, 10, color));
  for (let i = 0; i < 78; i++) dot(12 + ((i * 73) % 230), (i * 33) % 47, i % 3 ? '#956b8e' : ivory);
  oval(130, 22, 13, 13, '#5c395a');
  oval(130, 22, 11, 11, gold);
  oval(130, 21, 10, 10, butter);
  oval(135, 18, 9, 9, '#49315d');
  for (const [x, y] of [
    [93, 23],
    [162, 32],
    [146, 14],
    [207, 32],
    [69, 28],
    [105, 40],
  ])
    star(x, y, 2, cream);
  for (let i = 0; i < 27; i++) {
    const x = i * 10,
      y = 43 + ((i * 13) % 17);
    const color = i % 3 === 0 ? '#302443' : '#382342';
    rect(x, y, 10, 79 - y, color);
    rect(x + 2, y - 3, 5, 3, color);
    if (i % 2) rect(x + 5, y - 9, 1, 8, color);
    for (let j = 0; j < 5; j++)
      rect(x + 1 + ((j * 2 + i) % 3) * 3, y + 2 + 4 * j, 2, 2, j % 3 ? '#805061' : gold);
  }
  // Distant windows, then a polished floor with half a dozen reflected lights.
  for (let j = 0; j < 10; j++) {
    const y = 72 + j * 7;
    rect(0, y, 256, 7, ['#783445', '#64293d', '#813442'][j % 3]);
    rect(0, y, 256, 1, '#48213b');
    for (let i = 0; i < 8; i++) {
      const x = (i * 51 + j * 37) % 256;
      rect(x, y + 1, 1, 6, '#48213b');
      rect(x + 2, y + 2 + (i % 4), i % 2 ? 10 : 17, 1, '#9b4143');
    }
  }
  for (const [x, y, w] of [
    [52, 86, 37],
    [128, 83, 39],
    [203, 86, 37],
    [80, 122, 34],
    [136, 128, 36],
    [186, 122, 32],
  ]) {
    oval(x, y, w, 6, '#9b4945');
    oval(x, y, w - 6, 4, '#b25a45');
    oval(x, y, w - 13, 3, plum);
  }
  // Warm colored stage lights and their brass cans.
  for (const [x, end] of [
    [39, 78],
    [88, 45],
    [169, 208],
    [218, 177],
  ]) {
    ctx.globalAlpha = 0.105;
    for (let y = 13; y < 114; y++) {
      const k = (y - 13) / 100;
      rect(x + (end - x) * k - 5 - 21 * k, y, Math.floor(10 + 42 * k), 1, x < 70 || x > 200 ? light : butter);
    }
    ctx.globalAlpha = 1;
    box(x - 4, 7, 9, 6, steel);
    rect(x - 4, 12, 9, 2, gold);
    rect(x - 2, 12, 5, 2, ivory);
  }
  // Two layers of gathered velvet, cords, tassels and bulbs.
  for (let side = 0; side < 2; side++) {
    ctx.save();
    if (side) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    for (let x = 0; x < 128; x++) {
      const y = Math.round(6 + 20 * Math.pow(1 - x / 128, 3));
      rect(x, 0, 1, y + 2, ink);
      rect(x, 0, 1, y, [plum, red, '#c73d42', '#a32b40', '#631e3b'][Math.floor(x / 4) % 5]);
      dot(x, y, gold);
      if (x % 8 === 3) rect(x - 1, y + 1, 2, 2, butter);
    }
    for (let y = 0; y < 136; y++) {
      const w = Math.floor(11 + 26 * (Math.max(0, 64 - y) / 64) ** 1.55 + (9 * Math.max(0, y - 65)) / 71);
      rect(0, y, w + 2, 1, ink);
      for (let x = 0; x < w; x++)
        dot(x, y, [plum, '#8b2338', '#cb4043', '#a32a37', '#6b1d32'][Math.floor((x * 16) / w) % 5]);
      dot(w, y, amber);
    }
    rect(0, 63, 14, 5, amber);
    rect(0, 64, 15, 2, gold);
    disk(13, 65, 2, 2, butter);
    line(13, 67, 17, 75, gold);
    rect(16, 75, 3, 5, gold);
    ctx.restore();
  }
  // Amplifiers, a coil of cable, and the lip of the stage.
  for (const x of [21, 214]) {
    box(x, 89, 20, 20, steel);
    box(x + 2, 94, 16, 13, black);
    for (let i = 0; i < 4; i++) rect(x + 3 + i * 4, 91, 2, 1, i === 3 ? rose : butter);
    for (let i = 0; i < 5; i++) rect(x + 3, 96 + 2 * i, 14, 1, '#493449');
  }
  oval(39, 117, 9, 3, ink);
  oval(39, 117, 7, 2, '#813442');
  line(33, 106, 33, 115, ink);
  line(46, 118, 60, 118, ink);
  line(193, 118, 218, 118, ink);
  line(218, 118, 225, 109, ink);
  rect(0, 135, 256, 9, ink);
  rect(0, 135, 256, 1, amber);
  for (let x = 7; x < 256; x += 16) {
    oval(x, 137, 5, 2, plum);
    rect(x - 3, 135, 7, 2, gold);
    rect(x - 2, 135, 5, 1, ivory);
  }
}

function performers(ctx, step, hits) {
  const { rect, dot, line, oval, disk, box, star } = pens(ctx);
  const { keys = 0, drums = 0, pad = 0, bass = 0, lead = 0, bell = 0 } = hits;
  function limb(x, y, u, v, c) {
    line(x - 2, y - 2, u - 2, v - 2, ink, 5);
    line(x - 1, y - 1, u - 1, v - 1, c, 3);
  }
  function paw(x, y, c = ivory) {
    disk(x, y, 2, 2, c);
    dot(x - 1, y - 1, ivory);
  }
  function eyes(x, y, d = 4) {
    for (const i of [-d, d]) {
      oval(x + i, y, 1, 2, ink);
      dot(x + i - 1, y - 1, ivory);
    }
  }
  function bow(x, y, color) {
    rect(x - 4, y - 2, 3, 5, color);
    rect(x - 2, y - 1, 5, 3, color);
    rect(x + 2, y - 2, 3, 5, color);
    rect(x - 1, y - 1, 3, 3, ink);
    dot(x, y, cream);
  }
  function keysRow(x, y, n) {
    box(x, y, n * 3, 7, ivory);
    for (let i = 0; i < n; i++) {
      rect(x + 2 + 3 * i, y, 1, 7, steel);
      if (![2, 6].includes(i % 7)) rect(x + 2 + 3 * i, y, 2, 4, ink);
    }
  }
  // Organist. The eyes behind the big glasses catch the footlights.
  const oy = 53 + keys;
  disk(49, 67, 13, 14, blue);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) rect(49 + s * 10 - Math.floor(j / 2), oy - 14 + j, j + 1, 1, ink);
    rect(48 + s * 10, oy - 10, 3, 6, blue);
  }
  disk(49, oy, 13, 10, blue);
  oval(49, oy + 4, 10, 6, cream);
  for (const x of [43, 55]) {
    disk(x, oy - 1, 6, 6, gold);
    oval(x, oy - 1, 5, 5, ink);
    oval(x, oy - 1, 4, 4, ivory);
    oval(x + 1, oy, 2, 3, ink);
    rect(x, oy - 2, 2, 2, ivory);
  }
  rect(47, oy + 2, 5, 2, amber);
  rect(48, oy + 4, 3, 1, gold);
  dot(49, oy + 5, gold);
  bow(49, oy + 11, rose);
  for (const x of [34, 62]) rect(x, 78, 3, 10, ink);
  box(29, 70, 41, 11, red);
  rect(29, 79, 41, 1, rose);
  keysRow(30, 70, 13);
  for (const s of [-1, 1]) {
    const x = 49 + s * 9,
      y = 68 + ((step % 4 === 0) === (s === 1) ? keys : 0);
    limb(49 + s * 12, 65, x, y, blue);
    paw(x, y, cream);
  }
  // Frog on a raised drum riser.
  box(96, 79, 64, 5, plum);
  rect(96, 79, 64, 1, rose);
  const fy = 50 + drums;
  disk(128, fy, 13, 9, mint);
  for (const x of [121, 135]) {
    disk(x, fy - 7, 5, 6, mint);
    oval(x, fy - 6, 4, 4, ivory);
    oval(x, fy - 5, 2, 3, ink);
    dot(x - 1, fy - 6, ivory);
    oval(x + (x < 128 ? -2 : 2), fy + 2, drums ? 3 : 2, 1, pink);
  }
  oval(128, fy + 5, 7, 3, butter);
  rect(123, fy + 2, 11, 1, ink);
  dot(122, fy + 1, ink);
  dot(134, fy + 1, ink);
  if (drums) {
    rect(125, fy + 3, 7, 2, ink);
    rect(127, fy + 4, 3, 1, rose);
  }
  for (const s of [-1, 1]) {
    const down = step % 4 < 2 === (s === 1) && drums;
    const x = 128 + s * 17,
      y = down ? 62 : 56;
    limb(128 + s * 8, 58, x, y, mint);
    line(x, y, x + s * 8, down ? 57 : 40, ink, 2);
    line(x, y, x + s * 8, down ? 57 : 40, cream);
    paw(x, y, mint);
    const u = 128 + s * 25;
    rect(u, 58, 1, 22, ink);
    oval(u, 58, 8, 2, amber);
    oval(u, 57, 8, 1, gold);
    rect(u - 1, 55, 3, 2, butter);
    box(x - 6, 65, 13, 10, red);
    rect(x - 6, 65, 13, 2, cream);
    rect(x - 4, 68, 2, 6, rose);
    rect(x + 3, 68, 1, 6, amber);
    rect(x - 6, 74, 13, 1, gold);
  }
  disk(128, 72, 12, 12, gold);
  disk(128, 72, 10, 10, ivory);
  for (const s of [-1, 1]) {
    rect(121 + (s + 1) * 4, 67, 2, 7, red);
    rect(125 + (s + 1) * 4, 67, 2, 7, red);
  }
  rect(122, 70, 4, 1, red);
  for (const y of [67, 70, 73]) rect(130, y, 4, 1, red);
  // Headphone dog and sampler.
  const dy = 51 + pad;
  disk(206, 67, 12, 10, sea);
  disk(206, dy - 2, 14, 13, ink);
  oval(206, dy - 2, 13, 12, rose);
  for (const x of [193, 219]) {
    disk(x, dy + 3, 5, 9, amber);
    box(x - 3, dy - 4, 7, 10, ink);
    rect(x - 2, dy - 3, 5, 8, rose);
    rect(x - 1, dy - 2, 2, 6, gold);
  }
  disk(206, dy, 11, 11, gold);
  oval(201, dy - 1, 5, 6, amber);
  oval(206, dy + 5, 7, 5, cream);
  eyes(206, dy - 1, 5);
  oval(206, dy + 2, 3, 2, ink);
  dot(205, dy + 1, ivory);
  rect(205, dy + 4, 2, 2, ink);
  rect(203, dy + 6, 6, 1, ink);
  if (pad) rect(205, dy + 7, 3, 3, rose);
  box(186, 69, 40, 14, steel);
  for (let k = 0; k < 7; k++)
    for (let j = 0; j < 2; j++)
      box(189 + 5 * k, 71 + j * 5, 3, 3, [red, rose, blue, mint, amber][(k + j + pad) % 5]);
  for (const s of [-1, 1]) {
    const x = 206 + s * (pad ? 8 : 11);
    limb(206 + s * 11, 64, x, 68 + pad, sea);
    paw(x, 68 + pad, gold);
  }

  // Cat with shades. The sunburst bass crosses the jacket and angles upstage.
  const cy = 90 + bass;
  for (const s of [-1, 1]) {
    limb(76 + s * 5, 111, 76 + s * 7, 119, black);
    box(72 + s * 8, 119, 8, 3, ivory);
  }
  disk(76, 106, 13, 10, rose);
  rect(73, 98, 6, 13, ivory);
  for (const s of [-1, 1])
    for (let j = 0; j < 11; j++) {
      rect(76 + s * 11 - (j >> 1), cy - 15 + j, j + 1, 1, ink);
      if (j >= 4) rect(76 + s * 11 - (j >> 2), cy - 14 + j, 1 + (j >> 1), 1, rose);
    }
  disk(76, cy, 13, 10, black);
  oval(76, cy + 5, 8, 4, ivory);
  for (const x of [66, 78]) {
    box(x, cy - 3, 9, 5, ink);
    rect(x + 1, cy - 3, 3, 1, blue);
    dot(x + 1, cy - 2, ivory);
  }
  rect(64, cy - 4, 25, 1, gold);
  rect(74, cy - 1, 4, 1, ink);
  rect(74, cy + 3, 4, 2, rose);
  dot(76, cy + 5, ink);
  rect(77, cy + 6, 3, 1, ink);
  for (const s of [-1, 1])
    for (const i of [0, 1]) line(76 + s * 8, cy + 4 + i * 2, 76 + s * 15, cy + 3 + 4 * i, cream);
  disk(65, 112, 9, 7, red);
  disk(74, 109, 6, 6, red);
  oval(66, 111, 8, 6, rose);
  oval(68, 110, 5, 4, gold);
  oval(70, 111, 3, 3, ink);
  limb(72, 109, 97, 96, amber);
  line(71, 108, 98, 94, cream);
  box(96, 92, 6, 5, gold);
  for (const x of [97, 100]) rect(x, 90, 1, 2, ivory);
  paw(66, 108 + bass);
  paw(88 + bass, 101 - bass);
  // The little glockenspiel player.
  const my = 91 - bell;
  disk(186, 108, 10, 11, red);
  for (const x of [177, 195]) {
    disk(x, my - 6, 7, 7, gold);
    oval(x, my - 6, 5, 5, pink);
  }
  disk(186, my, 11, 10, gold);
  oval(186, my + 5, 8, 4, cream);
  eyes(186, my, 5);
  oval(186, my + 3, 2, 1, ink);
  rect(185, my + 5, 3, 1, red);
  bow(183, my - 9 - bell, rose);
  for (const s of [-1, 1]) {
    const x = 186 + s * 11;
    rect(x, 114, 2, 8, ink);
    const down = step % 4 < 2 === (s === 1) && bell;
    line(x, 104, x + 4 * s, down ? 108 : 95, ink, 2);
    line(x, 104, x + 4 * s, down ? 108 : 95, ivory);
    disk(x + 4 * s, down ? 108 : 95, 2, 2, rose);
    paw(x, 104, gold);
  }
  box(169, 110, 35, 5, amber);
  for (let i = 0; i < 8; i++) box(170 + 4 * i, 107, 3, 8 - (i >> 1), [rose, gold, mint, blue][i % 4]);
  // A cockatoo in a turquoise suit, front and centre with a keytar.
  const y = 98 + lead;
  for (const s of [-1, 1]) {
    limb(130 + s * 6, 116, 130 + s * 9, 126, sea);
    box(126 + s * 10, 125, 9, 3, gold);
  }
  disk(130, 114, 13, 9, sea);
  rect(127, 106, 6, 13, ivory);
  bow(130, 110, rose);
  for (let j = 0; j < 3; j++) {
    const x = 122 + 5 * j;
    limb(x, y - 8, x - 7 + j * 2, y - 13 - (j % 2) * 2, rose);
    line(x, y - 8, x - 7 + j * 2, y - 13 - (j % 2) * 2, gold);
  }
  disk(130, y, 12, 10, ivory);
  oval(123, y + 2, 3, 3, pink);
  eyes(133, y - 2, 4);
  oval(135, y + 3, 5, 3, ink);
  oval(135, y + 2, 5, 2, gold);
  rect(133, y + 5, 4, lead ? 3 : 1, amber);
  limb(141, 115, 155, 107, mint);
  box(150, 105, 8, 4, mint);
  for (let j = 0; j < 33; j++) {
    const top = 116 - (j >> 2);
    rect(113 + j, top, 1, 11, ink);
    rect(113 + j, top + 1, 1, 9, mint);
    if (j > 2 && j < 30) rect(113 + j, top + 2, 1, 6, j % 3 ? ivory : steel);
    if (j > 2 && j < 30 && j % 3 === 0 && j !== 9 && j !== 21) rect(113 + j, top + 2, 2, 3, ink);
  }
  paw(120, 116 + lead);
  paw(150, 110 - lead);
  if (step >= 0)
    for (const [x, y, hit] of [
      [33, 37, keys],
      [106, 30, drums],
      [222, 35, pad],
      [58, 79, bass],
      [149, 89, lead],
      [204, 87, bell],
    ]) {
      if (hit) star(x, y, hit, butter);
    }
}

// Use the notes in the score rather than an unrelated timer. Both sections
// are four bars long. Motion sleeps when paused, hidden, or off screen.
export function mountBand(root, audio) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute('aria-hidden', 'true');
  root.replaceChildren(canvas);
  const ctx = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  backdrop.width = W;
  backdrop.height = H;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true,
    last = -2,
    timer,
    bpm = 0,
    events = [];
  const role = {
    kick: 'drums',
    snare: 'drums',
    hat: 'pad',
    bass: 'bass',
    pluck: 'keys',
    pad: 'keys',
    lead: 'lead',
    bell: 'bell',
  };
  function draw() {
    clearTimeout(timer);
    const playing = visible && !document.hidden && !reduce.matches && !audio.paused && !audio.ended && bpm;
    const step = playing ? Math.floor((audio.currentTime * bpm) / 15) : -1;
    if (step !== last) {
      ctx.drawImage(backdrop, 0, 0);
      performers(ctx, step, events[step] || {});
      last = step;
    }
    if (playing)
      timer = setTimeout(
        draw,
        Math.max(24, Math.min(95, (((step + 1) * 15) / bpm - audio.currentTime) * 1000 + 6)),
      );
  }
  for (const event of ['playing', 'pause', 'seeked', 'ended', 'emptied']) audio.addEventListener(event, draw);
  document.addEventListener('visibilitychange', draw);
  reduce.addEventListener('change', draw);
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      draw();
    }).observe(canvas);
  return (score, light) => {
    club(backdrop.getContext('2d'), light);
    events = [];
    bpm = score?.tempo || 0;
    let offset = 0;
    for (const section of score?.sections || []) {
      const track = score.tracks[section.track];
      for (const note of track.steps)
        for (const i of [note.i].flat()) {
          if (role[note.voice]) (events[offset + i] ??= {})[role[note.voice]] = 2;
        }
      offset += 16 * section.bars;
    }
    last = -2;
    draw();
  };
}
