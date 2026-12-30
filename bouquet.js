'use strict';

const $ = (selector) => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const canvas = $('canvas');
const art = document.createElement('canvas');
art.width = canvas.width;
art.height = canvas.height;
const ctx = art.getContext('2d');
const W = 540,
  H = 612;
const grid = new Map();
const dx = 4.85,
  dy = 7;
let seed = 1342;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const clamp = (t) => Math.max(0, Math.min(1, t));
const shade = (palette, t) =>
  palette[Math.round(clamp(t) * (palette.length - 1))];

// Each position holds one character. Later layers hide the stems behind the petals.
function put(x, y, glyph, color) {
  const col = Math.round(x / dx),
    row = Math.round(y / dy);
  grid.set(row * 120 + col, { x: col * dx, y: row * dy, glyph, color });
}
function area(cx, cy, w, h, paint) {
  for (let j = Math.floor((cy - h) / dy); j <= (cy + h) / dy; j++) {
    for (let i = Math.floor((cx - w) / dx); i <= (cx + w) / dx; i++) {
      const x = i * dx,
        y = j * dy;
      paint(x - cx, y - cy, x, y);
    }
  }
}

const foliage = [
  '#197259',
  '#209d67',
  '#34c773',
  '#61e578',
  '#91f57f',
  '#c4ff97',
];
function leaf(x0, y0, x1, y1, r, bend, pale = 0) {
  const ax = x1 - x0,
    ay = y1 - y0,
    length = Math.hypot(ax, ay);
  const a = ax / length,
    b = ay / length;
  area(
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    Math.abs(ax) / 2 + r + 40,
    Math.abs(ay) / 2 + r + 40,
    (_, __, x, y) => {
      const t = ((x - x0) * a + (y - y0) * b) / length;
      if (t < 0 || t > 1) return;
      const wave = Math.sin(t * Math.PI);
      const v = -(x - x0) * b + (y - y0) * a - bend * wave;
      const span = r * wave ** 0.82 * (1.13 - 0.32 * t);
      if (Math.abs(v) > span + 1) return;
      const side = v * Math.sign(ax) > 0;
      const mid = Math.abs(v) < 2.4;
      const light = 0.13 + t * 0.48 + (side ? 0.29 : 0) + pale + rand() * 0.09;
      put(
        x,
        y,
        mid
          ? Math.abs(a) < 0.3
            ? '|'
            : ax > 0
              ? '/'
              : '\\'
          : side
            ? 'x'
            : '/',
        mid ? '#c2ff92' : shade(foliage, light),
      );
    },
  );
}
function stem(x, y, xe, ye, bend, thin = false) {
  for (let j = Math.round(y / dy); j <= ye / dy; j++) {
    const t = (j * dy - y) / (ye - y);
    const xx = x + (xe - x) * t + bend * Math.sin(t * Math.PI);
    const slope = (xe - x + bend * Math.PI * Math.cos(t * Math.PI)) / (ye - y);
    const g = Math.abs(slope) < 0.24 ? '|' : slope > 0 ? '\\' : '/';
    put(xx, j * dy, g, thin ? '#76c677' : '#b2f689');
    if (!thin) put(xx + dx, j * dy, g, '#43bc6a');
  }
}

// Arched stems, folded leaves and little sprigs of baby's breath.
function greenery() {
  leaf(270, 475, 88, 128, 26, 30);
  leaf(263, 478, 442, 134, 30, -32);
  leaf(260, 450, 339, 110, 28, 5);
  leaf(275, 462, 200, 102, 40, -37, 0.05);
  leaf(270, 468, 75, 298, 45, -15);
  leaf(280, 463, 481, 290, 45, 20);
  leaf(274, 451, 208, 239, 29, 25);
  leaf(277, 476, 343, 234, 32, -14);
  for (const [x, y, xe, b] of [
    [85, 240, 311, 18],
    [166, 107, 286, -14],
    [280, 76, 275, -20],
    [400, 136, 250, 0],
    [466, 229, 231, -10],
    [251, 215, 296, -11],
    [370, 246, 242, 14],
  ]) {
    stem(x, y, xe, 588 - Math.abs(xe - 270) * 0.36, b);
  }
  leaf(236, 444, 45, 320, 31, -16, 0.09);
  leaf(299, 455, 504, 320, 31, 14, 0.12);
  leaf(262, 468, 133, 259, 34, 13, 0.04);
  leaf(300, 470, 410, 286, 30, -10, 0.06);
  leaf(268, 481, 125, 397, 21, -4, 0.14);
  leaf(279, 485, 441, 396, 21, 0, 0.13);
  function sprig(x, y, tipX, tipY, dir) {
    stem(tipX, tipY, x, y, dir * 5, true);
    for (let i = 0; i < 5; i++) {
      const side = i % 2 ? -1 : 1;
      const t = i * 0.132;
      const xx = tipX + (x - tipX) * t,
        yy = tipY + (y - tipY) * t;
      const X = xx + side * (i ? 16 + rand() * 12 : 3),
        Y = yy - 15;
      stem(X, Y, xx, yy, 0, true);
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        put(
          X + dx * u,
          Y + dy * v,
          u || v ? '*' : 'o',
          u || v ? pick(['#f8ffdb', '#fff8e6', '#ffffee']) : '#ffde65',
        );
      }
    }
  }
  sprig(142, 247, 63, 125, -1);
  sprig(400, 200, 456, 77, 1);
  sprig(227, 420, 173, 296, -1);
  sprig(313, 452, 399, 341, 1);
  sprig(307, 240, 339, 145, 1);
}

const gold = ['#ec7612', '#ffa51f', '#ffca26', '#ffdb39', '#ffea52', '#fff48c'];
const pollen = [
  '#d15a20',
  '#e87224',
  '#ff8a28',
  '#ffad35',
  '#ffd450',
  '#ffe375',
];
const pink = ['#df236e', '#fa3983', '#ff5798', '#ff78ae', '#ff9bc4', '#ffc0d9'];
const cream = [
  '#ffd585',
  '#fff3ad',
  '#fff6c5',
  '#fffbdc',
  '#fffdec',
  '#ffffff',
];
const lilac = [
  '#8051e0',
  '#a06afc',
  '#bc87ff',
  '#d3a6ff',
  '#e5c4ff',
  '#f4e3ff',
];
const coral = [
  '#b51443',
  '#e5234f',
  '#ff375a',
  '#ff5162',
  '#ff7a7c',
  '#ffa39d',
];
const blush = [
  '#e74384',
  '#ff689d',
  '#ff8eb6',
  '#ffa7ca',
  '#ffbfd8',
  '#ffe2ed',
];

function daisy(cx, cy, r, count, angle, colors, ratio = 0.31) {
  // Two whorls of elliptical petals surround the raised golden centre.
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < count; i++) {
      const a = angle + ((i + layer * 0.5 + rand() * 0.11) * tau) / count;
      const ca = Math.cos(a),
        sa = Math.sin(a);
      const len = r * (0.94 + rand() * 0.08) * (layer ? 1 : 0.69);
      const width = ((r * 1.78) / count) * (0.88 + rand() * 0.23);
      const wobble = rand() * 0.13;
      area(cx, cy, r, r, (u, v, x, y) => {
        const t = (u * ca + v * sa) / len;
        const q = (-u * sa + v * ca) / width;
        const d = ((t - 0.58) / 0.44) ** 2 + q * q;
        if (d > 1) return;
        const light =
          0.16 +
          t * 0.55 -
          q * 0.13 -
          (v / r) * 0.13 +
          wobble +
          rand() * 0.16 -
          (layer ? 0 : 0.32);
        put(x, y, d > 0.88 ? '*' : pick('@@@#O'), shade(colors, light));
      });
    }
  }
  const cr = r * ratio;
  area(cx, cy, cr, cr, (u, v, x, y) => {
    const d = Math.hypot(u, v) / cr;
    if (d > 1) return;
    const value =
      0.64 - d * 0.21 - ((v + u * 0.44) / cr) * 0.32 + rand() * 0.27;
    put(x, y, pick('@@@#O'), shade(colors === gold ? pollen : gold, value));
  });
}

function rose(cx, cy, r, angle, colors) {
  area(cx, cy, r * 1.1, r * 1.1, (u, v, x, y) => {
    const a = Math.atan2(v, u) + angle;
    const d = Math.hypot(u, v) / r;
    const edge = 0.93 + 0.058 * Math.sin(6 * a) + 0.026 * Math.cos(3 * a);
    if (d > edge) return;
    put(
      x,
      y,
      pick('@@@8#'),
      shade(colors, 0.32 + 0.24 * (d - v / r) + rand() * 0.11),
    );
  });
  for (let j = 0; j < 4; j++) {
    const n = [5, 4, 3, 2][j];
    const radius = [0.96, 0.79, 0.55, 0.31][j] * r;
    for (let i = 0; i < n; i++) {
      const a = angle + (i * tau) / n + j * 2.13;
      const ca = Math.cos(a),
        sa = Math.sin(a);
      area(cx, cy, r, r, (u, v, x, y) => {
        const t = (u * ca + v * sa) / radius;
        const q = (-u * sa + v * ca) / radius;
        const d = ((t - 0.46 + 0.16 * q) / 0.52) ** 2 + (q / 0.66) ** 2;
        if (d > 1) return;
        const light =
          0.05 + 0.54 * t - 0.17 * q - (0.13 * v) / r + rand() * 0.13;
        const rim = d > 0.61 && t > 0.35;
        put(
          x,
          y,
          rim ? '@' : pick('@@#O'),
          shade(colors, light + (rim ? 0.39 : -0.13)),
        );
      });
    }
  }
  area(cx, cy, 14, 14, (u, v, x, y) => {
    if (Math.hypot(u, v) < 11)
      put(x, y, '@', colors === coral ? '#ffc596' : '#ffe6b4');
  });
}

function bow() {
  const ribbon = [
    '#bf265f',
    '#ed3f79',
    '#ff6395',
    '#ff8aae',
    '#ffaac7',
    '#ffd0df',
  ];
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 16; j++) {
      const t = j / 16;
      const y = 476 + j * dy;
      const center = 270 + s * (t * 74 + Math.sin(t * 5) * 9);
      for (let k = -3; k <= 3; k++) {
        if (t > 0.84 + Math.abs(k) * 0.057) continue;
        put(
          center + k * dx,
          y,
          '%',
          shade(
            ribbon,
            0.36 +
              0.17 * Math.sin(8 * t) +
              k * 0.07 +
              (Math.abs(k) == 3 ? 0.35 : 0),
          ),
        );
      }
    }
    const a = s === 1 ? -0.32 : 0.36;
    area(270 + s * 60, 463, 90, 64, (_, __, x, y) => {
      const u = x - 270,
        v = y - 479;
      const t = (u * Math.cos(a) + v * Math.sin(a)) * s;
      const q = -u * Math.sin(a) + v * Math.cos(a);
      const d = ((t - 63) / 62) ** 2 + (q / (23 + t * 0.14)) ** 2;
      if (d > 1.05) return;
      const inner = ((t - 70) / 45) ** 2 + ((q + 3) / 13) ** 2;
      if (inner < 1) return;
      const shine = d > 0.8 || Math.abs(q - 13) < 3;
      put(
        x,
        y,
        pick('@@#%'),
        shade(
          ribbon,
          0.2 + t / 270 - q * 0.006 + (shine ? 0.31 : 0) + rand() * 0.07,
        ),
      );
    });
  }
  area(270, 479, 25, 26, (u, v, x, y) => {
    if ((u / 21) ** 4 + (v / 21) ** 4 < 1)
      put(x, y, '@', shade(ribbon, 0.51 - v / 71 - u / 87 + rand() * 0.12));
  });
}
greenery();
daisy(465, 233, 62, 10, 0.9, gold, 0.26);
daisy(84, 242, 71, 10, 0.62, gold, 0.3);
daisy(283, 76, 72, 9, 0.21, cream);
daisy(157, 111, 80, 8, 0.27, pink);
rose(406, 137, 75, 0.32, coral);
rose(241, 229, 82, -0.34, blush);
daisy(368, 274, 70, 8, 0.1, lilac, 0.32);
bow();

// Render the text once at high resolution, then reveal it one row at a time.
function draw() {
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 7.65px Bouquet, monospace';
  for (const { x, y, glyph, color } of grid.values()) {
    ctx.fillStyle = color;
    ctx.fillText(glyph, x, y);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.globalAlpha = 0.63;
  ctx.filter = 'blur(12px)';
  ctx.drawImage(art, 0, 0, W, H);
  ctx.restore();
  fit();
}
function fit() {
  const scale = Math.min(3, (canvas.clientWidth * devicePixelRatio) / W);
  if (!scale) return;
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const target = canvas.getContext('2d');
  target.imageSmoothingQuality = 'high';
  target.drawImage(art, 0, 0, canvas.width, canvas.height);
}

function stars() {
  const sky = $('.sky');
  sky.replaceChildren();
  const bounds = $('.greeting').getBoundingClientRect();
  const colors = ['#ffc696', '#fc91b2', '#efe4fc', '#c4b8ff', '#fff3bd'];
  const count = Math.max(60, Math.floor((innerWidth * innerHeight) / 8000));
  for (let i = 0; i < count; i++) {
    const star = document.createElement('i');
    const plus = i % 5 === 0,
      size = plus ? 5 + rand() * 6 : rand() * 1.7 + 0.8;
    const x = rand() * 100,
      y = rand() * 100;
    const px = (x * innerWidth) / 100,
      py = (y * innerHeight) / 100;
    if (
      py < 84 ||
      (px > bounds.left - 14 &&
        px < bounds.right + 14 &&
        py > bounds.top - 10 &&
        py < bounds.bottom + 12)
    )
      continue;
    star.className = 'star' + (plus ? ' cross' : '');
    star.style.cssText =
      'left:' +
      x +
      '%;top:' +
      y +
      '%;color:' +
      pick(colors) +
      ';--s:' +
      size +
      'px;--bright:' +
      ((plus ? 0.55 : 0.23) + rand() * 0.36) +
      ';--time:' +
      (1.4 + rand() * 2.9) +
      's;animation-delay:-' +
      rand() * 4 +
      's';
    sky.append(star);
  }
}

const bouquet = $('#bouquet'),
  replay = $('#replay');
const caption = $('.caption'),
  nameLine = $('h1'),
  message = $('.message');
function play() {
  for (const el of [
    canvas,
    caption,
    nameLine,
    message,
    replay.firstElementChild,
  ]) {
    el.getAnimations().forEach((a) => a.cancel());
  }
  if (reduced.matches) {
    bouquet.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 240 });
    return;
  }
  const both = { fill: 'backwards' };
  canvas.animate(
    [{ clipPath: 'inset(0 0 100%)' }, { clipPath: 'inset(0 0 0%)' }],
    { duration: 1240, easing: 'steps(87,end)', ...both },
  );
  caption.animate([{ opacity: 0 }, { opacity: 1 }], {
    delay: 1020,
    duration: 350,
    ...both,
  });
  function type(el, delay, duration, n) {
    el.animate(
      [
        { clipPath: 'inset(-50% 100% -50% -20%)' },
        { clipPath: 'inset(-50% 0 -50% -20%)' },
      ],
      { delay, duration, easing: 'steps(' + n + ',end)', ...both },
    );
  }
  type(nameLine, 1290, 325, 5);
  type(message, 1700, 895, message.textContent.trim().length);
}
function hearts(event) {
  const box = canvas.getBoundingClientRect();
  const x = event.detail ? event.clientX : box.left + box.width * 0.5;
  const y = event.detail ? event.clientY : box.top + box.height * 0.44;
  for (let i = 0; i < (reduced.matches ? 1 : 10); i++) {
    const heart = document.createElement('img');
    heart.src = 'heart.svg';
    heart.className = 'floating';
    heart.alt = '';
    heart.width = 12 + Math.floor(rand() * 16);
    heart.style.left = x - heart.width / 2 + 'px';
    heart.style.top = y - heart.width / 2 + 'px';
    document.body.append(heart);
    const tx = rand() * 220 - 110,
      ty = -80 - rand() * 155;
    const frames = reduced.matches
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { transform: 'scale(.2)', opacity: 0 },
          {
            offset: 0.2,
            transform: 'translate(' + tx * 0.65 + 'px,' + ty * 0.23 + 'px)',
            opacity: 1,
          },
          {
            transform:
              'translate(' +
              tx +
              'px,' +
              ty +
              'px) rotate(' +
              tx * 0.28 +
              'deg)',
            opacity: 0,
          },
        ];
    heart.animate(frames, {
      duration: 920 + rand() * 640,
      easing: 'ease-out',
    }).onfinish = () => heart.remove();
  }
}
stars();
new ResizeObserver(() => {
  fit();
  stars();
}).observe(bouquet);
bouquet.addEventListener('click', hearts);
replay.addEventListener('click', () => {
  play();
  if (!reduced.matches)
    replay.firstElementChild.animate(
      [{ transform: 'rotate(0)' }, { transform: 'rotate(-360deg)' }],
      { duration: 560, easing: 'ease-out' },
    );
});
document.fonts
  .load('800 8px Bouquet')
  .catch(() => {})
  .then(() => {
    draw();
    play();
  });
