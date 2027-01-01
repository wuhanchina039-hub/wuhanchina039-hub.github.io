import qrcode from './qrcode.mjs';

const cards = new Map();
const ink = '#28271f';
const muted = '#5e6961';
const green = '#184339';
const rust = '#a1472c';
const font = '"PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';
const W = 550;
const inset = 34;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function type(ctx, px, weight = 400, color = ink) {
  ctx.font = `${weight} ${px}px ${font}`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
}

function wrap(ctx, text, width) {
  if (!text) return [];
  const result = [];
  for (const paragraph of text.split('\n')) {
    let current = '';
    for (const char of paragraph) {
      if (current && ctx.measureText(current + char).width > width) {
        let last = '';
        if (/[，。！？、：；）》」”]/u.test(char) && current.length > 1) {
          last = current.slice(-1);
          current = current.slice(0, -1);
        }
        result.push(current);
        current = last;
      }
      current += char;
    }
    if (current) result.push(current);
  }
  return result;
}

function write(ctx, text, x, y, width, options = {}) {
  const { px = 18, weight = 400, color = ink, line = 29, measure = false } = options;
  type(ctx, px, weight, color);
  for (const value of wrap(ctx, text, width)) {
    if (!measure) ctx.fillText(value, x, y);
    y += line;
  }
  return y;
}

function truncate(ctx, text, maxW) {
  if (!text || ctx.measureText(text).width <= maxW) return text || '';
  let out = '';
  for (const ch of text) {
    if (ctx.measureText(`${out}${ch}…`).width > maxW) break;
    out += ch;
  }
  return `${out}…`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function diamond(ctx, cx, cy, r = 3, color = rust) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

function quoteBox(ctx, text, x, y, width, options, measure) {
  const { px = 19, weight = 500, color = '#1a1b16', line = 31 } = options;
  const padX = 18;
  const padY = 12;
  const endY = write(ctx, text, x + padX, y + padY, width - padX - 14, { px, weight, color, line, measure: true });
  const boxH = Math.max(0, endY - y + padY - (line - px) * 0.45);
  if (!measure && boxH > 12) {
    roundRect(ctx, x, y, width, boxH, 4);
    ctx.fillStyle = 'rgba(241, 235, 222, 0.58)';
    ctx.fill();
    ctx.fillStyle = rust;
    ctx.fillRect(x, y, 3, boxH);
    write(ctx, text, x + padX, y + padY, width - padX - 14, { px, weight, color, line, measure: false });
  }
  return y + boxH;
}

function drawQR(ctx, url, x, y, maxSize) {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const count = qr.getModuleCount();
  const innerMax = maxSize - 12;
  const step = Math.floor(innerMax / (count + 8));
  const qrSize = step * (count + 8);
  const boxSize = qrSize + 12;
  const boxX = Math.round(x + (maxSize - boxSize) / 2);
  roundRect(ctx, boxX, y, boxSize, boxSize, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2dac8';
  ctx.lineWidth = 1;
  ctx.stroke();
  const cursor = boxX + 6;
  const topY = y + 6;
  ctx.fillStyle = '#1f2722';
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) ctx.fillRect(cursor + (col + 4) * step, topY + (row + 4) * step, step, step);
    }
  }
}

function paper(ctx, height, accent) {
  const wash = ctx.createLinearGradient(0, 0, W, 0);
  wash.addColorStop(0, '#faf6ee');
  wash.addColorStop(.25, '#fcf9f2');
  wash.addColorStop(.78, '#fcf9f2');
  wash.addColorStop(1, '#faf6ee');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, height);
  ctx.strokeStyle = '#afa28127';
  ctx.lineWidth = .45;
  for (let n = 0; n < 57; n += 1) {
    const x = (n * 137) % W;
    const y = (n * 157) % height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 9, y - 2, x + 17, y + 1);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e3dccb';
  ctx.lineWidth = 1;
  ctx.strokeRect(12.5, 12.5, W - 25, height - 25);
  ctx.fillStyle = accent || green;
  ctx.fillRect(0, 0, W, 5);
}

function banner(ctx, level, data, image, book) {
  const light = level === 'article';
  const base = book?.accent ?? green;
  const ends = { fish: '#216152', notes: '#a65124', 'life-possibilities': '#215f75', ai: '#415c4f' };
  if (!light) {
    const gradient = ctx.createLinearGradient(0, 0, W, 102);
    gradient.addColorStop(0, book ? base : '#3a8470');
    gradient.addColorStop(1, book ? (ends[book.id] ?? '#1f4f43') : '#1c4d41');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, 102);
    const sheen = ctx.createRadialGradient(W * .72, 8, 6, W * .72, 8, W * .68);
    sheen.addColorStop(0, '#ffffff34');
    sheen.addColorStop(1, '#ffffff00');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, 102);
    ctx.beginPath();
    ctx.arc(58, 52, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#fcf9f2';
    ctx.fill();
    ctx.drawImage(image, 36, 30, 44, 44);
    ctx.font = '600 23px Georgia, serif';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fffdf6';
    ctx.fillText(data.site.name, 96, 28);
    const sub = (data.site.kicker || '').replace(/^ZhaoZhaoLab\s*·\s*/u, '') || '一条正在思考的鱼';
    write(ctx, sub, 96, 61, 410, { color: '#dce6e1', px: 13.5, line: 18 });
  } else {
    ctx.drawImage(image, inset, 29, 38, 38);
    const rawLabel = [book?.name, data.page.section].filter(Boolean).join(' · ');
    type(ctx, 13.5, 500, green);
    const label = truncate(ctx, rawLabel, 276);
    const pillW = Math.min(308, Math.ceil(ctx.measureText(label).width) + 32);
    roundRect(ctx, inset + 48, 35, pillW, 27, 4);
    ctx.fillStyle = 'rgba(232, 224, 206, 0.52)';
    ctx.fill();
    ctx.strokeStyle = '#dfd6c1';
    ctx.lineWidth = 1;
    ctx.stroke();
    diamond(ctx, inset + 60, 48.5, 2.5, rust);
    type(ctx, 13.5, 500, green);
    ctx.fillText(label, inset + 70, 41.5);
    ctx.font = 'italic 600 15px Georgia, serif';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#6f7b73';
    const brandW = ctx.measureText(data.site.name).width;
    ctx.fillText(data.site.name, W - inset - brandW, 41);
    ctx.fillStyle = '#e5dfd0';
    ctx.fillRect(inset, 82, W - inset * 2, 1);
  }
}

function siteBody(ctx, data, images, measure) {
  const area = W - 2 * inset;
  let y = write(ctx, data.site.headline, inset, 124, area, { px: 22.5, weight: 700, color: green, line: 33, measure });
  if (!measure) {
    ctx.fillStyle = rust;
    ctx.fillRect(inset, y + 10, 32, 1.5);
  }
  y = write(ctx, data.site.hook, inset, y + 22, area, { px: 14.5, color: '#384038', line: 23.5, measure });
  if (!measure) {
    ctx.fillStyle = '#e5dfd0';
    ctx.fillRect(inset, y + 14, area, 1);
  }
  y += 28;
  for (const [i, book] of data.books.entries()) {
    let textY = write(ctx, book.name, 100, y, 416, { px: 18, color: green, weight: 700, line: 24, measure });
    textY = write(ctx, book.status, 100, textY + 2, 416, { px: 12.5, color: book.url ? muted : rust, line: 18, measure });
    textY = write(ctx, book.siteQuestion, 100, textY + 5, 416, { px: 13.5, color: '#3b433b', line: 21, measure });
    if (!measure) ctx.drawImage(images[i], inset, y + 2, 52, 69);
    y = Math.max(textY, y + 71) + 16;
  }
  return y - 2;
}

function bookBody(ctx, book, image, measure) {
  const area = W - 2 * inset;
  if (!measure) ctx.drawImage(image, inset, 124, 136, 181);
  let y = write(ctx, book.name, 188, 126, 328, { px: 25, color: green, weight: 700, line: 34, measure });
  y = write(ctx, book.status, 188, y + 5, 328, { px: 13, color: book.url ? muted : rust, line: 19, measure });
  y = write(ctx, book.hook, 188, y + 8, 328, { px: 14.5, color: '#384038', line: 23, measure });
  y = Math.max(y, 124 + 181) + 18;
  if (book.quote) {
    y = quoteBox(ctx, book.quote, inset, y, area, { px: 17.5, weight: 500, color: '#161712', line: 28 }, measure) + 16;
  }
  for (const question of book.questions ?? []) {
    if (!measure) diamond(ctx, inset + 6, y + 10.5, 2.5, rust);
    y = write(ctx, question, inset + 18, y, area - 18, { px: 13.5, color: '#3d453d', line: 22, measure }) + 10;
  }
  return y - 2;
}

function articleBody(ctx, data, measure) {
  const area = W - 2 * inset;
  let y = write(ctx, data.page.title, inset, 104, area, { px: 29, color: '#161712', weight: 700, line: 41, measure }) + 14;
  if (data.page.lead) {
    y = write(ctx, data.page.lead, inset, y, area, { px: 16, color: '#3b423b', line: 27, measure }) + 18;
  }
  if (data.page.quote) {
    y = quoteBox(ctx, data.page.quote, inset, y, area, { px: 19.5, weight: 500, color: '#1a1b16', line: 32 }, measure);
  }
  return y + 10;
}

function footer(ctx, url, y, footerCall) {
  ctx.fillStyle = '#e0d8c7';
  ctx.fillRect(inset, y - 14, W - inset * 2, 1);
  drawQR(ctx, url, inset, y + 2, 152);
  const x = 208;
  write(ctx, '微信里长按识别二维码', x, y + 12, 304, { px: 18, weight: 700, color: green, line: 24 });
  write(ctx, '或用手机相机扫一扫', x, y + 40, 304, { px: 15, color: muted, line: 22 });
  const callEnd = write(ctx, footerCall || '不用下载 App，不用登录，扫码即读', x, y + 70, 304, { px: 13.5, color: ink, line: 21 });
  write(ctx, url.replace(/^https:\/\//u, ''), x, Math.min(y + 124, callEnd + 16), 304, { px: 13.5, color: green, line: 19 });
}

async function render(level, data) {
  const book = data.books.find(item => item.id === data.page.book);
  const logo = await loadImage(data.site.logo);
  const covers = level === 'site' ? await Promise.all(data.books.map(item => loadImage(item.cover))) : [];
  const cover = level === 'book' ? await loadImage(book.cover) : null;
  const canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d');
  const body = level === 'site' ? measure => siteBody(ctx, data, covers, measure)
    : level === 'book' ? measure => bookBody(ctx, book, cover, measure)
      : measure => articleBody(ctx, data, measure);
  const end = body(true);
  const height = Math.max(end + 212, level === 'article' ? 580 : 545);
  const inWeChat = /MicroMessenger/iu.test(navigator.userAgent);
  const scale = inWeChat ? 2 : (devicePixelRatio >= 3 ? 3 : 2);
  canvas.width = W * scale;
  canvas.height = Math.ceil(height * scale);
  ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  paper(ctx, height, level === 'site' ? green : book?.accent);
  banner(ctx, level, data, logo, level === 'site' ? null : book);
  body(false);
  footer(ctx, level === 'site' ? data.site.url : data.page.url, height - 186, data.site.footerCall);
  return inWeChat ? canvas.toDataURL('image/jpeg', 0.92) : canvas.toDataURL('image/png');
}

export function poster(level, data) {
  const key = level === 'site' ? data.site.url : data.page.url;
  if (!cards.has(key)) {
    cards.set(key, render(level, data).catch(error => {
      cards.delete(key);
      throw error;
    }));
  }
  return cards.get(key);
}
