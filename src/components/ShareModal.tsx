import React, { useRef, useState, useEffect } from 'react';
import { X, Download, Copy, Check, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ShareData {
  type: 'quote' | 'poem' | 'book' | 'idiom';
  title: string;
  itemTitle?: string;
  // Quote / Book / Idiom / Poem details
  content?: string;
  author?: string;
  source?: string;
  dynasty?: string;
  coverEmoji?: string;
  coverUrl?: string;
  word?: string;
  pinyin?: string;
  explanation?: string;
}

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ShareData | null;
}

type PresetType = 'cream' | 'dark' | 'green' | 'sakura' | 'classic';

interface PresetStyle {
  id: PresetType;
  name: string;
  bgDesc: string;
  badgeClass: string;
}

const PRESETS: PresetStyle[] = [
  { id: 'cream', name: '暖和纸 (Cream)', bgDesc: '米黄竹笺，熟宣书香', badgeClass: 'bg-[#FAF6EE] text-[#2C2C2C] border group-hover:border-[#C9A86A]' },
  { id: 'dark', name: '曜石靛 (Indigo)', bgDesc: '浩瀚星悬，湛蓝深空', badgeClass: 'bg-gradient-to-r from-slate-900 to-indigo-950 text-slate-100 border-none' },
  { id: 'green', name: '青绿山 (Jade)', bgDesc: '山青葱茂，茗香半盏', badgeClass: 'bg-[#E4EBE1] text-[#1E3A2F] border group-hover:border-[#94A891]' },
  { id: 'sakura', name: '樱之华 (Sakura)', bgDesc: '落樱暖金，落日晚霞', badgeClass: 'bg-gradient-to-r from-pink-50 to-[#FFE4E1] text-[#3A1E47] border group-hover:border-[#EAAEA2]' },
  { id: 'classic', name: '水墨白 (Classic)', bgDesc: '简净双栏，经典留白', badgeClass: 'bg-white text-black border border-black' },
];

// Book cards use a radial "微光晕染" wash. Each preset maps to a 3-stop glow ramp.
interface BookPalette {
  bg: string; light: string; mid: string; deep: string;
  accent: string; title: string; quote: string; muted: string; dot: string;
}
const BOOK_PALETTES: Record<PresetType, BookPalette> = {
  cream: { bg: '#FAF6EF', light: '#F4E3C8', mid: '#D9B98A', deep: '#B8925F', accent: '#9A7442', title: '#3B2E1E', quote: '#3a3022', muted: '#7a6b55', dot: '#B08D5B' },
  dark: { bg: '#FAF6EF', light: '#BBD8ED', mid: '#5B9AC4', deep: '#2C679B', accent: '#3B6CB7', title: '#23324a', quote: '#2c2c2c', muted: '#7a7266', dot: '#8fa7c4' },
  green: { bg: '#F6F7F0', light: '#CFE0C4', mid: '#8FB79A', deep: '#4E8065', accent: '#4A7C5F', title: '#22382C', quote: '#243026', muted: '#6b7d6c', dot: '#87A98E' },
  sakura: { bg: '#FDF6F2', light: '#F6DDE0', mid: '#E5AFB8', deep: '#C07B8D', accent: '#B97080', title: '#3A1E47', quote: '#3a2833', muted: '#8a6b74', dot: '#C99AA8' },
  classic: { bg: '#FAF6EF', light: '#E9E9E5', mid: '#C2C3BE', deep: '#8A8C86', accent: '#2C2C2C', title: '#222222', quote: '#2c2c2c', muted: '#6b6b6b', dot: '#9a9a94' },
};

// New A-style layout for book shares only. Other content types keep the original
// one-page almanac design in drawAndSave below.
const drawBookCard = async (
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  data: ShareData,
  preset: PresetType,
  isAlive: () => boolean,
): Promise<string | null> => {
  const c = BOOK_PALETTES[preset] || BOOK_PALETTES.dark;
  const fontSerif = '"Noto Serif SC", "Songti SC", "SimSun", serif';
  const fontSans = '"Inter", "PingFang SC", system-ui, sans-serif';
  const W = canvas.width, H = canvas.height;

  const resolveCover = (raw?: string): string | undefined => {
    if (!raw) return undefined;
    if (raw.startsWith('/covers/') || raw.startsWith('covers/')) return raw.startsWith('/') ? raw : `/${raw}`;
    if (raw.includes('doubanio.com')) {
      const f = raw.substring(raw.lastIndexOf('/') + 1);
      if (f.endsWith('.jpg')) return `/covers/${f}`;
    }
    if (/^s\d+\.jpg$/.test(raw)) return `/covers/${raw}`;
    return raw;
  };
  const fallbackCovers = ['s1070959.jpg', 's1008848.jpg', 's1015872.jpg', 's1070222.jpg'];
  let hash = 0;
  for (const ch of data.title || '') hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const coverSrc = resolveCover(data.coverUrl) || `/covers/${fallbackCovers[hash % fallbackCovers.length]}`;

  let cover: HTMLImageElement | null = null;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = coverSrc;
    await new Promise<void>((resolve) => {
      img.onload = () => { cover = img; resolve(); };
      img.onerror = () => { cover = null; resolve(); };
    });
  } catch { cover = null; }
  if (!isAlive()) return null;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = c.accent;
  ctx.font = `34px ${fontSerif}`;
  ctx.fillText('微光在线', 92, 86);
  const brandW = ctx.measureText('微光在线').width;
  ctx.fillStyle = '#b8b0a2';
  ctx.fillText('·', 92 + brandW + 16, 86);
  const dotW = ctx.measureText('·').width;
  ctx.fillStyle = c.accent;
  ctx.fillText('一日一书', 92 + brandW + 16 + dotW + 16, 86);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a89f90';
  ctx.font = `30px ${fontSans}`;
  ctx.fillText('VOL. 015', W - 92, 92);

  // Glow wash
  const ax = 80, ay = 236, aw = 920, ah = 940;
  const cx = ax + aw / 2, cy = ay + ah * 0.42;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 720);
  grad.addColorStop(0, c.light);
  grad.addColorStop(0.45, c.mid);
  grad.addColorStop(1, c.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(ax, ay, aw, ah);

  ctx.save();
  ctx.translate(cx, ay + ah / 2);
  ctx.scale(1, 440 / 400);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 400);
  halo.addColorStop(0, 'rgba(255,255,255,0.42)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 400, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ([[70, 90, 20, 29], [392, 372, 14, 21]] as const).forEach(([sx, sy, r, rr]) => {
    const px = ax + (sx / 460) * aw, py = ay + (sy / 470) * ah;
    ctx.fillStyle = 'rgba(246,233,196,0.85)';
    ctx.beginPath(); ctx.arc(px, py, r * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(246,233,196,0.15)';
    ctx.beginPath(); ctx.arc(px, py, rr * 2, 0, Math.PI * 2); ctx.fill();
  });
  ([[400, 96], [58, 356], [410, 200]] as const).forEach(([sx, sy]) => {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(ax + (sx / 460) * aw, ay + (sy / 470) * ah, 5, 0, Math.PI * 2); ctx.fill();
  });

  // Floating real cover
  const cw = 448, ch = 672, bx = cx - cw / 2, by = ay + (ah - ch) / 2 + 12;
  ctx.save();
  ctx.shadowColor = 'rgba(8,40,70,0.45)';
  ctx.shadowBlur = 68;
  ctx.shadowOffsetY = 24;
  if (cover) {
    const s = Math.max(cw / cover.width, ch / cover.height);
    const sw = cw / s, sh = ch / s;
    const sx = (cover.width - sw) / 2, sy = (cover.height - sh) / 2;
    ctx.drawImage(cover, sx, sy, sw, sh, bx, by, cw, ch);
  } else {
    ctx.fillStyle = c.deep;
    ctx.fillRect(bx, by, cw, ch);
  }
  ctx.restore();

  // Text block
  const tx = 104, ty = 1206;
  const title = (data.title || '').replace(/[《》]/g, '');
  let ts = 132;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  do {
    ctx.font = `bold ${ts}px ${fontSerif}`;
    if (ctx.measureText(title).width <= 900) break;
    ts -= 4;
  } while (ts > 60);
  ctx.fillStyle = c.title;
  ctx.fillText(title, tx, ty);

  const en = 'A BOOK A DAY';
  ctx.fillStyle = c.dot;
  ctx.font = `26px ${fontSans}`;
  let ex = tx;
  const enY = ty + ts + 24;
  for (const ch of en) {
    ctx.fillText(ch, ex, enY);
    ex += ctx.measureText(ch).width + 11;
  }

  ctx.fillStyle = c.muted;
  ctx.font = `36px ${fontSerif}`;
  const auY = enY + 26 + 36;
  ctx.fillText(data.author || '', tx, auY);

  ctx.fillStyle = c.accent;
  ctx.fillRect(tx, auY + 36 + 42, 104, 6);

  ctx.fillStyle = c.quote;
  ctx.font = `60px ${fontSerif}`;
  const qY = auY + 36 + 42 + 6 + 38;
  let line = '', yy = qY;
  const maxW = 820, lh = 90;
  for (const ch of Array.from(data.content || '')) {
    if (ch === '\n') {
      if (line) { ctx.fillText(line, tx, yy); line = ''; }
      yy += lh;
      continue;
    }
    if (ctx.measureText(line + ch).width > maxW && line) {
      ctx.fillText(line, tx, yy); line = ch; yy += lh;
    } else {
      line += ch;
    }
  }
  if (line) ctx.fillText(line, tx, yy);

  const now = new Date();
  const ds = `${String(now.getMonth() + 1).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#b0a899';
  ctx.font = `28px ${fontSerif}`;
  ctx.fillText(ds, W - 104, H - 60);

  return canvas.toDataURL('image/png');
};

// Poem shares: horizontal left-aligned layout on warm paper with a faint ink-wash
// mountain range filling the lower whitespace. No seal, minimal footer.
const drawPoemCard = (
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  data: ShareData,
): string | null => {
  const fontSerif = '"Noto Serif SC", "Songti SC", "SimSun", serif';
  const W = canvas.width, H = canvas.height, M = 96;

  const wrap = (text: string, maxW: number): string[] => {
    const out: string[] = [];
    let line = '';
    for (const ch of Array.from(text)) {
      if (ctx.measureText(line + ch).width > maxW && line) {
        out.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    if (line) out.push(line);
    return out;
  };

  const drawMountains = (baseY: number, height: number, colorTop: string, colorBottom: string) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.bezierCurveTo(W * 0.08, baseY - height * 0.5, W * 0.18, baseY - height * 0.95, W * 0.30, baseY - height * 0.62);
    ctx.bezierCurveTo(W * 0.42, baseY - height * 0.32, W * 0.50, baseY - height * 1.15, W * 0.64, baseY - height * 0.75);
    ctx.bezierCurveTo(W * 0.78, baseY - height * 0.40, W * 0.88, baseY - height * 0.88, W, baseY - height * 0.55);
    ctx.lineTo(W, baseY + 300);
    ctx.lineTo(0, baseY + 300);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, baseY - height, 0, baseY + 120);
    g.addColorStop(0, colorTop);
    g.addColorStop(1, colorBottom);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#F3EDE0';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,100,70,0.045)';
  ctx.lineWidth = 1;
  for (let x = 48; x < W; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 48; y < H; y += 90) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  const dynasty = data.dynasty || '';
  const author = data.author || '';
  const title = (data.title || '').replace(/[《》]/g, '');

  // Header
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E5B43';
  ctx.font = `30px ${fontSerif}`;
  ctx.fillText('微光在线 · 每日一诗', M, 130);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#A8967E';
  ctx.font = `26px ${fontSerif}`;
  ctx.fillText(dynasty, W - M, 132);

  // Title (horizontal, left aligned)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#2E2A24';
  ctx.font = `bold 84px ${fontSerif}`;
  const titleLines = wrap(title, W - 2 * M);
  titleLines.forEach((l, i) => ctx.fillText(l, M, 290 + i * 100));
  const authorY = 290 + titleLines.length * 100 + 18;
  ctx.fillStyle = '#8A7A64';
  ctx.font = `32px ${fontSerif}`;
  ctx.fillText(`${dynasty} · ${author}`, M, authorY);
  ctx.fillStyle = '#B23A2E';
  ctx.fillRect(M, authorY + 70, 64, 5);

  // Ink-wash mountains behind the verse
  drawMountains(1560, 520, 'rgba(90,105,115,0.13)', 'rgba(90,105,115,0.015)');
  drawMountains(1560, 330, 'rgba(70,85,95,0.16)', 'rgba(70,85,95,0.02)');

  // Verse: horizontal left-aligned, auto-fit so long poems never overflow
  const normalized = (data.content || '').replace(/\\n/g, '\n');
  const rows: string[] = [];
  normalized.split('\n').forEach(ln => wrap(ln, W - 2 * M).forEach(w => rows.push(w)));
  let fontSize = 62, gap = 118;
  const bodyTop = authorY + 150, bodyBottom = 1520;
  for (let attempt = 0; attempt < 12; attempt++) {
    ctx.font = `${fontSize}px ${fontSerif}`;
    const longest = Math.max(1, ...rows.map(r => ctx.measureText(r).width));
    if (longest <= W - 2 * M) break;
    fontSize = Math.floor(fontSize * (W - 2 * M) / longest);
  }
  gap = Math.round(fontSize * 1.9);
  for (let attempt = 0; attempt < 12; attempt++) {
    if (bodyTop + rows.length * gap <= bodyBottom || fontSize <= 34) break;
    fontSize -= 3;
    gap = Math.round(fontSize * 1.9);
  }
  ctx.fillStyle = '#1F1C18';
  ctx.font = `${fontSize}px ${fontSerif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  rows.forEach((l, i) => ctx.fillText(l, M, bodyTop + i * gap));

  // Footer: one line only, no seal / badge / slogan
  ctx.strokeStyle = 'rgba(120,100,70,.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(M, 1580);
  ctx.lineTo(W - M, 1580);
  ctx.stroke();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E5B43';
  ctx.font = `32px ${fontSerif}`;
  ctx.fillText(`《${title}》 · ${author}`, M, 1620);
  const now = new Date();
  const ds = `${String(now.getMonth() + 1).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8A7A64';
  ctx.font = `30px ${fontSerif}`;
  ctx.fillText(ds, W - M, 1622);

  return canvas.toDataURL('image/png');
};

// Idiom shares: light 田字格 for each character, syllable-aligned pinyin, Chinese
// line-break rules, faint bamboo filling the whitespace, minimal footer.
const drawIdiomCard = (
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  data: ShareData,
): string | null => {
  const fontSerif = '"Noto Serif SC", "Songti SC", "SimSun", serif';
  const fontSans = '"Inter", "PingFang SC", system-ui, sans-serif';
  const W = canvas.width, H = canvas.height, M = 96;
  const word = data.word || data.itemTitle || '每日成语';
  const pinyin = data.pinyin || '';
  const explanation = data.explanation || data.content || '';
  const sourceRaw = (data.source || '').trim();
  const sourceText = sourceRaw && sourceRaw !== '无' ? sourceRaw : '暂无确切出处';

  // Chinese text should never start a line with closing punctuation.
  const noLineStart = new Set([
    '，', '。', '；', '：', '！', '？', '、', '）', '》', '」', '』', '】', '”', '’', '…', '—',
    ',', '.', ';', ':', '!', '?', ')', ']',
  ]);
  const wrapText = (text: string, maxW: number): string[] => {
    const out: string[] = [];
    let line = '';
    for (const ch of Array.from(text)) {
      if (ctx.measureText(line + ch).width > maxW && line) {
        if (noLineStart.has(ch)) {
          const arr = Array.from(line);
          let keep = arr.length - 1;
          while (keep > 0 && (noLineStart.has(arr[keep]) || ctx.measureText(arr.slice(keep).join('') + ch).width > maxW)) keep--;
          if (keep > 0) {
            out.push(arr.slice(0, keep).join(''));
            line = arr.slice(keep).join('') + ch;
          } else {
            out.push(line);
            line = ch;
          }
        } else {
          out.push(line);
          line = ch;
        }
      } else {
        line += ch;
      }
    }
    if (line) out.push(line);
    return out;
  };

  const fitText = (text: string, maxW: number, start: number, min: number, top: number, bottom: number, ratio: number) => {
    let size = start, lines: string[] = [], gap = 0;
    for (;;) {
      ctx.font = `${size}px ${fontSerif}`;
      lines = wrapText(text, maxW);
      gap = Math.round(size * ratio);
      if (top + lines.length * gap <= bottom || size <= min) break;
      size -= 2;
    }
    return { size, lines, gap };
  };

  const clampLines = (lines: string[], max: number, maxW: number): string[] => {
    if (lines.length <= max) return lines;
    const out = lines.slice(0, max);
    let last = out[max - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    out[max - 1] = last + '…';
    return out;
  };

  const drawBamboo = (x: number, top: number, bottom: number, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#4B5A4E';
    ctx.fillStyle = '#4B5A4E';
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.bezierCurveTo(x - 18, top + 320, x + 22, bottom - 320, x - 6, bottom);
    ctx.stroke();
    for (let y = top + 150; y < bottom; y += 210) {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y); ctx.stroke();
    }
    const leaf = (lx: number, ly: number, len: number, angle: number) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -18, len, 0);
      ctx.quadraticCurveTo(len * 0.45, 12, 0, 0);
      ctx.fill();
      ctx.restore();
    };
    leaf(x - 4, top + 260, 170, -0.42); leaf(x + 4, top + 330, 150, 0.38);
    leaf(x + 2, top + 610, 190, -0.30); leaf(x - 8, top + 700, 160, 0.44);
    leaf(x - 2, bottom - 260, 180, -0.36); leaf(x + 2, bottom - 190, 150, 0.34);
    ctx.restore();
  };

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#F3EDE0';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,100,70,0.045)';
  ctx.lineWidth = 1;
  for (let x = 48; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 48; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E5B43';
  ctx.font = `30px ${fontSerif}`;
  ctx.fillText('微光在线 · 每日一词', M, 130);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#A8967E';
  ctx.font = `26px ${fontSerif}`;
  ctx.fillText('成语', W - M, 132);

  drawBamboo(920, 620, 1480, 0.055);
  drawBamboo(1000, 760, 1490, 0.04);

  const chars = Array.from(word || '每日成语');
  const pinyinParts = pinyin.trim().split(/\s+/);
  const gap = 18;
  const box = Math.min(126, Math.floor((W - 2 * M - gap * (chars.length - 1)) / chars.length));
  const charSize = Math.min(104, Math.floor(box * 0.82));
  const pinyinSize = Math.min(26, Math.floor(box * 0.22));
  const wordY = 310;

  chars.forEach((ch, i) => {
    const bx = M + i * (box + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillRect(bx, wordY, box, box);
    ctx.strokeStyle = '#C9B8A0';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, wordY, box, box);
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(150,125,95,0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + box / 2, wordY); ctx.lineTo(bx + box / 2, wordY + box);
    ctx.moveTo(bx, wordY + box / 2); ctx.lineTo(bx + box, wordY + box / 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#8A7A64';
    ctx.font = `${pinyinSize}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(pinyinParts[i] || '', bx + box / 2, wordY - 16);

    ctx.fillStyle = '#2E2A24';
    ctx.font = `bold ${charSize}px ${fontSerif}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, bx + box / 2, wordY + box / 2 + 4);
  });

  const lineEnd = wordY + box + 40;
  ctx.fillStyle = '#B23A2E';
  ctx.fillRect(M, lineEnd, 64, 5);

  ctx.fillStyle = '#B23A2E';
  ctx.fillRect(M, lineEnd + 95, 12, 12);
  ctx.fillStyle = '#8A7A64';
  ctx.font = `26px ${fontSerif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('释义', M + 28, lineEnd + 86);

  const fit = fitText(explanation, W - 2 * M, 58, 40, lineEnd + 150, 1370, 1.7);
  ctx.fillStyle = '#1F1C18';
  ctx.font = `${fit.size}px ${fontSerif}`;
  fit.lines.forEach((l, i) => ctx.fillText(l, M, lineEnd + 150 + i * fit.gap));

  const sy = 1430, sh = 170;
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.fillRect(M, sy, W - 2 * M, sh);
  ctx.fillStyle = '#B23A2E';
  ctx.fillRect(M, sy, 6, sh);
  ctx.fillStyle = '#8A7A64';
  ctx.font = `26px ${fontSerif}`;
  ctx.fillText('出处', M + 36, sy + 28);
  ctx.fillStyle = '#4A443A';
  ctx.font = `30px ${fontSerif}`;
  clampLines(wrapText(sourceText, W - 2 * M - 72), 2, W - 2 * M - 72)
    .forEach((l, i) => ctx.fillText(l, M + 36, sy + 72 + i * 44));

  ctx.strokeStyle = 'rgba(120,100,70,.34)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(M, 1700); ctx.lineTo(W - M, 1700); ctx.stroke();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E5B43';
  ctx.font = `32px ${fontSerif}`;
  ctx.fillText(`${word} · ${pinyin}`, M, 1740);
  const now = new Date();
  const ds = `${String(now.getMonth() + 1).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8A7A64';
  ctx.font = `30px ${fontSerif}`;
  ctx.fillText(ds, W - M, 1742);

  return canvas.toDataURL('image/png');
};

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, data }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<PresetType>('cream');
  const [imgUrl, setImgUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !data) return;

    let isSubscribed = true;

    const drawAndSave = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Book and poem use their dedicated layouts; other types keep the almanac below.
      if (data.type === 'book') {
        const url = await drawBookCard(ctx, canvas, data, selectedPreset, () => isSubscribed);
        if (isSubscribed && url) setImgUrl(url);
        return;
      }
      if (data.type === 'poem') {
        const url = drawPoemCard(ctx, canvas, data);
        if (isSubscribed && url) setImgUrl(url);
        return;
      }
      if (data.type === 'idiom') {
        const url = drawIdiomCard(ctx, canvas, data);
        if (isSubscribed && url) setImgUrl(url);
        return;
      }

      // Pick a random cover if book cover is not provided
      const covers = [
        's1008848.jpg', 's1015872.jpg', 's10199588.jpg', 's1020454.jpg', 
        's10205753.jpg', 's10206185.jpg', 's1024407.jpg', 's1034062.jpg', 
        's10431840.jpg', 's1044902.jpg', 's1045431.jpg', 's1067491.jpg', 
        's1067911.jpg', 's1070222.jpg', 's1070937.jpg', 's1070959.jpg',
        's1076372.jpg', 's1077996.jpg', 's1078958.jpg', 's1099483.jpg'
      ];
      const randomCover = covers[Math.floor(Math.random() * covers.length)];
      
      const getResolvedCoverUrl = (url?: string) => {
        if (!url) return undefined;
        if (url.startsWith('/covers/') || url.startsWith('covers/')) {
          return url.startsWith('/') ? url : `/${url}`;
        }
        if (url.includes('doubanio.com')) {
          const filename = url.substring(url.lastIndexOf('/') + 1);
          if (filename && filename.endsWith('.jpg')) {
            return `/covers/${filename}`;
          }
        }
        const filenameMatch = url.match(/^(s\d+\.jpg)$/);
        if (filenameMatch) {
          return `/covers/${filenameMatch[1]}`;
        }
        return url;
      };

      const resolvedUrl = (data.type === 'book' && data.coverUrl) ? getResolvedCoverUrl(data.coverUrl) : undefined;
      const imgUrlToLoad = resolvedUrl || `/covers/${randomCover}`;

      let loadedImg: HTMLImageElement | null = null;
      if (data.type === 'book' || data.type === 'quote') {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.src = imgUrlToLoad;
          await new Promise<void>((resolve) => {
            img.onload = () => { loadedImg = img; resolve(); };
            img.onerror = () => { loadedImg = null; resolve(); };
          });
        } catch (e) {
          console.error('Failed to pre-load image', e);
        }
      }

      if (!isSubscribed) return;

      // Clear Canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const fontSerif = '"Noto Serif SC", "Songti SC", "SimSun", serif';
      const fontSans = '"Inter", "system-ui", "sans-serif"';
      
      // Draw Background
      ctx.fillStyle = '#FDFBF7';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Outer Border
      ctx.strokeStyle = '#D1D1D1';
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

      // ---------------- Header Left ----------------
      ctx.fillStyle = '#2C2C2C';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      
      let sourceText = '《微光 GLOW》';
      if (data.source) sourceText = `《${data.source}》`;
      else if (data.itemTitle) sourceText = `《${data.itemTitle}》`;
      else if (data.title) sourceText = `《${data.title}》`;
      
      ctx.font = `28px ${fontSerif}`;
      ctx.fillText(sourceText, 80, 100);
      
      let authorText = '';
      if (data.author) authorText = `作家，${data.author}`;
      else if (data.dynasty && data.author) authorText = `诗人，[${data.dynasty}] ${data.author}`;
      else if (data.type === 'idiom') authorText = `词语，${data.title}`;
      
      ctx.font = `24px ${fontSans}`;
      ctx.fillText(authorText, 86, 145);

      // ---------------- Header Right (Date) ----------------
      const now = new Date();
      const monthEng = now.toLocaleString('en-US', { month: 'long' }).toUpperCase();
      const dayNum = now.getDate().toString();
      const weekday = now.toLocaleString('zh-CN', { weekday: 'long' });
      let lunarDate = '';
      try {
        const lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' });
        lunarDate = '农历' + lunarFormatter.format(now);
      } catch(e) {}

      ctx.textAlign = 'center';
      
      ctx.fillStyle = '#000000';
      ctx.font = `40px ${fontSerif}`;
      ctx.fillText(monthEng, 900, 100);
      
      // Giant Day Number
      ctx.font = `220px ${fontSerif}`;
      ctx.fillText(dayNum, 900, 120);

      // Separator Line
      ctx.beginPath();
      ctx.moveTo(820, 370);
      ctx.lineTo(980, 370);
      ctx.strokeStyle = '#2C2C2C';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = `bold 28px ${fontSerif}`;
      ctx.fillText(weekday, 900, 400);
      
      ctx.font = `24px ${fontSerif}`;
      ctx.fillText(lunarDate, 900, 445);

      // ---------------- Middle Text ----------------
      let mainText = data.content || data.title;
      if (data.type === 'idiom' && data.explanation) {
        mainText = data.explanation;
      }
      if (data.type === 'poem' && data.content) {
        mainText = data.content.split('\\n').slice(0, 4).join('，');
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `44px ${fontSerif}`;
      
      const wrapText = (textStr: string, maxW: number, lineHeight: number, startX: number, startY: number) => {
        const normalized = textStr.replace(/\\n/g, '\n');
        const paragraphs = normalized.split('\n');
        let y = startY;
        
        for (const p of paragraphs) {
          const chars = Array.from(p);
          let currentLine = '';
          for (let i = 0; i < chars.length; i++) {
            const char = chars[i];
            const testLine = currentLine + char;
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxW && i > 0) {
              ctx.fillText(currentLine, startX, y);
              y += lineHeight;
              currentLine = char;
            } else {
              currentLine = testLine;
            }
          }
          if (currentLine) {
            ctx.fillText(currentLine, startX, y);
            y += lineHeight;
          }
        }
        return y;
      };

      let textBottomY = 520;
      
      if (data.type === 'idiom') {
        const word = data.title || '';
        const pinyin = data.pinyin || '';
        const pinyinParts = pinyin.split(/\s+/);
        const chars = Array.from(word);
        
        const boxSize = 120;
        const gap = 20;
        let startX = 80;
        let startY = 520;

        chars.forEach((char, idx) => {
          const x = startX + idx * (boxSize + gap);
          
          ctx.strokeStyle = '#D1D1D1';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, startY, boxSize, boxSize);

          ctx.save();
          ctx.strokeStyle = '#E0E0E0';
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(x + boxSize/2, startY);
          ctx.lineTo(x + boxSize/2, startY + boxSize);
          ctx.moveTo(x, startY + boxSize/2);
          ctx.lineTo(x + boxSize, startY + boxSize/2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#000000';
          ctx.font = `bold 72px ${fontSerif}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(char, x + boxSize/2, startY + boxSize/2 + 5);

          ctx.fillStyle = '#666666';
          ctx.font = `20px ${fontSans}`;
          ctx.textBaseline = 'bottom';
          ctx.fillText(pinyinParts[idx] || '', x + boxSize/2, startY - 10);
        });

        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#2C2C2C';
        ctx.font = `32px ${fontSerif}`;
        textBottomY = wrapText(`【释义】${data.explanation || ''}`, 700, 52, 80, startY + boxSize + 60);

        if (data.source) {
          ctx.fillStyle = '#666666';
          ctx.font = `24px ${fontSerif}`;
          textBottomY = wrapText(`【出处】${data.source}`, 700, 40, 80, textBottomY + 40);
        }
      } else {
        let mainText = data.content || data.title;
        
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = `44px ${fontSerif}`;
        textBottomY = wrapText(mainText, 700, 72, 80, 520);
      }

      // ---------------- Right Vertical Text ----------------
      let yiText = '宜 珍视';
      if (data.type === 'poem') yiText = '宜 赏月';
      if (data.type === 'book') yiText = '宜 读书';
      if (data.type === 'idiom') yiText = '宜 温故';
      if (data.type === 'quote') yiText = '宜 沉思';

      ctx.fillStyle = '#000000';
      ctx.font = `bold 100px ${fontSerif}`;
      ctx.textAlign = 'center';
      
      // Draw vertically
      for (let i = 0; i < yiText.length; i++) {
        const char = yiText[i];
        if (char === ' ') continue;
        ctx.fillText(char, 900, 550 + i * 110);
      }

      // ---------------- Illustration Image ----------------
      if (data.type === 'poem') {
        const radius = 180;
        const imgX = 400;
        
        // Find how much space we have
        const maxAllowedHeight = 1700 - (textBottomY + 80);
        if (maxAllowedHeight > radius * 2) {
          const imgY = textBottomY + 80 + radius;
          
          ctx.beginPath();
          ctx.arc(imgX, imgY, radius, 0, Math.PI * 2);
          const grad = ctx.createLinearGradient(imgX - radius, imgY - radius, imgX + radius, imgY + radius);
          grad.addColorStop(0, 'rgba(232, 228, 217, 0.4)');
          grad.addColorStop(1, 'rgba(213, 206, 196, 0.1)');
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.strokeStyle = '#E0E0E0';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = '#C0BDB5';
          ctx.font = `italic 64px ${fontSerif}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('诗', imgX, imgY);
        }
      } else if (loadedImg) {
        const imgMaxWidth = 720;
        const maxAllowedHeight = 1700 - (textBottomY + 80);
        const imgMaxHeight = Math.min(800, maxAllowedHeight);
        
        if (imgMaxHeight > 100) {
          let imgW = loadedImg.width;
          let imgH = loadedImg.height;
          
          const scale = Math.min(imgMaxWidth / imgW, imgMaxHeight / imgH);
          imgW = imgW * scale;
          imgH = imgH * scale;

          const imgX = 80;
          const imgY = textBottomY + 80;

          ctx.drawImage(loadedImg, imgX, imgY, imgW, imgH);
        }
      }

      // ---------------- Bottom Footer ----------------
      const bottomY = 1780;
      
      ctx.beginPath();
      ctx.moveTo(80, bottomY - 60);
      ctx.lineTo(1000, bottomY - 60);
      ctx.strokeStyle = '#E0E0E0';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000000';
      
      ctx.font = '36px sans-serif';
      ctx.fillText('✦', 80, bottomY);
      
      ctx.font = `bold 32px ${fontSans}`;
      ctx.fillText('GLOW × 单向历', 140, bottomY);
      
      ctx.font = `24px ${fontSerif}`;
      ctx.fillStyle = '#666666';
      ctx.fillText('Hi, 跟美好的文字打个招呼', 520, bottomY);
      
      try {
        const url = canvas.toDataURL('image/png');
        setImgUrl(url);
      } catch (err) {
        console.error('Failed to convert canvas to data URL', err);
      }
    };

    // Load fonts and fire render
    if (document.fonts) {
      document.fonts.ready.then(() => {
        drawAndSave();
      });
    } else {
      setTimeout(drawAndSave, 150);
    }

    return () => {
      isSubscribed = false;
    };
  }, [isOpen, selectedPreset, data]);

  const handleDownload = () => {
    if (!imgUrl) return;
    const link = document.createElement('a');
    link.download = `glow-card-${data?.type || 'share'}-${Date.now()}.png`;
    link.href = imgUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyToClipboard = async () => {
    if (!imgUrl) return;
    try {
      // In advanced browsers, we can write direct PNG Blob to clipboard!
      const response = await fetch(imgUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback: Copy raw text or notify them to long-press
      console.warn('Clipboard write image failed, trying raw text fallback', err);
      let textToCopy = '';
      if (data?.type === 'quote') {
        textToCopy = `"${data.content}" — ${data.author} ${data.source ? `《${data.source}》` : ''}`;
      } else if (data?.type === 'poem') {
        textToCopy = `《${data.title}》\n${data.dynasty} · ${data.author}\n${data.content}`;
      } else if (data?.type === 'book') {
        textToCopy = `《${data.title}》/ ${data.author}\n${data.content}`;
      } else if (data?.type === 'idiom') {
        textToCopy = `${data.word} (${data.pinyin})\n解析：${data.explanation}`;
      }
      try {
        await navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (e) {
        alert('无法复制到剪贴板，请长按图片保存。');
      }
    }
  };

  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl bg-theme-card border border-theme-border rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row h-[90vh] md:h-auto max-h-[92vh]"
      >
        {/* Hidden Canvas Builder */}
        <canvas
          ref={canvasRef}
          width={1080}
          height={1920}
          className="hidden"
        />

        {/* Visual Preview Left Section */}
        <div className="flex-1 bg-theme-sec p-6 md:p-10 flex flex-col items-center justify-center overflow-y-auto border-r border-theme-border relative min-h-[300px] md:min-h-0">
          <div className="absolute top-4 left-4 flex items-center gap-1.5 text-xs text-theme-muted font-mono tracking-wider">
            <Sparkles size={14} className="text-theme-accent animate-pulse" />
            LIVE POSTCARD PREVIEW
          </div>

          <div className="w-full max-w-[280px] md:max-w-[340px] aspect-[9/16] relative rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden bg-white group">
            {imgUrl ? (
              <img
                src={imgUrl}
                alt="Share preview card"
                className="w-full h-full object-contain pointer-events-auto select-all"
                style={{ contentVisibility: 'auto' }}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-theme-muted animate-pulse">正在生成精美卡片...</span>
              </div>
            )}
            
            {/* Soft overlay hint for mobile users */}
            <div className="absolute inset-x-0 bottom-3 text-center pointer-events-none opacity-0 group-hover:opacity-100 sm:group-hover:opacity-100 transition-opacity duration-300">
              <span className="bg-black/70 text-white text-[11px] px-2.5 py-1 rounded-full backdrop-blur-xs font-sans tracking-wide">
                移动端用户可长按卡片直接保存到相册
              </span>
            </div>
          </div>
        </div>

        {/* Customization & Preset Right Options panel */}
        <div className="w-full md:w-[380px] p-6 md:p-8 flex flex-col bg-theme-card">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-xl font-bold text-theme-primary">单向历卡片生成</h2>
              <p className="text-xs text-theme-secondary mt-1">保存今日灵感，将灵思永久凝固</p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-theme-sec text-theme-secondary hover:text-theme-primary rounded-full transition-colors border border-theme-border"
              aria-label="关闭分享弹窗"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 space-y-4">
             <div className="p-4 bg-theme-sec/50 border border-theme-border rounded-xl">
               <h3 className="text-sm font-semibold text-theme-primary mb-1">
                 {data.type === 'book' ? '书籍卡片风格' : data.type === 'poem' ? '诗词卡片风格' : data.type === 'idiom' ? '成语卡片风格' : '日历排版风格'}
               </h3>
               <p className="text-xs text-theme-muted">
                 {data.type === 'book'
                   ? '真实书封悬浮于微光晕染之上，择一色系收藏今日读到的句子。'
                   : data.type === 'poem'
                   ? '横排左对齐，宣纸远山留白，让诗句安静地落在纸上。'
                   : data.type === 'idiom'
                   ? '田字格排字，拼音逐字对齐，释义换行避开行首标点。'
                   : '灵感来自经典日历布局，配合优雅黑体与宋体排印。可用于社交媒体分享或收藏。'}
               </p>
             </div>
             {data.type === 'book' && (
               <div>
                 <h3 className="text-sm font-semibold text-theme-primary mb-2">配色</h3>
                 <div className="grid grid-cols-2 gap-2">
                   {PRESETS.map((p) => (
                     <button
                       key={p.id}
                       onClick={() => setSelectedPreset(p.id)}
                       className={`group flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                         selectedPreset === p.id
                           ? 'border-theme-accent ring-1 ring-theme-accent/40 bg-theme-sec'
                           : 'border-theme-border hover:bg-theme-sec/60'
                       }`}
                     >
                       <span className={`w-7 h-7 rounded-md shrink-0 border ${p.badgeClass}`} />
                       <span className="min-w-0">
                         <span className="block text-xs font-medium text-theme-primary truncate">{p.name}</span>
                         <span className="block text-[10px] text-theme-muted truncate">{p.bgDesc}</span>
                       </span>
                     </button>
                   ))}
                 </div>
               </div>
             )}
          </div>

          {/* Interactive Share Call-to-actions */}
          <div className="pt-6 border-t border-theme-border mt-6 space-y-2.5">
            <button
              onClick={handleCopyToClipboard}
              disabled={!imgUrl}
              className={`w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-theme-border font-medium text-sm transition-all text-theme-secondary hover:bg-theme-sec hover:text-theme-primary active:scale-98 ${copied ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 hover:text-emerald-600 hover:bg-emerald-500/10' : ''}`}
            >
              {copied ? (
                <>
                  <Check size={16} className="text-emerald-500" strokeWidth={3} />
                  <span>已复制到剪贴板！</span>
                </>
              ) : (
                <>
                  <Copy size={16} />
                  <span>复制图片 / 摘录 text</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownload}
              disabled={!imgUrl}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-theme-accent text-white rounded-xl font-medium text-sm hover:opacity-90 active:scale-98 shadow-sm transition-all"
            >
              <Download size={16} />
              <span>下载高清图片 (PNG)</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
