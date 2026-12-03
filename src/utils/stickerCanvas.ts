export type StickerMode = 'image' | 'brat' | 'ttp' | 'qc';
export type ImageFitMode = 'contain' | 'crop' | 'circle';
export type BratTheme = 'classic' | 'white' | 'dark';
export type TtpStyle = 'white' | 'gradient' | 'gold';

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderBratToCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  theme: BratTheme = 'classic'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 512;
  canvas.height = 512;
  ctx.clearRect(0, 0, 512, 512);

  const bg = theme === 'classic' ? '#8ACE00' : theme === 'white' ? '#FFFFFF' : '#0F172A';
  const fg = theme === 'dark' ? '#F8FAFC' : '#000000';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  const safeText = (text.trim() || 'raiden turbo').slice(0, 90).toLowerCase();
  const lines = wrapLines(safeText, 13);
  const fontSize = Math.max(40, Math.min(82, Math.floor(330 / Math.max(lines.length, 2))));

  ctx.save();
  ctx.filter = 'blur(1.2px)';
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${fontSize}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;

  const lineHeight = fontSize * 1.12;
  const startY = 256 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, idx) => {
    ctx.fillText(line, 256, startY + idx * lineHeight, 448);
  });
  ctx.restore();
}

export function renderTtpToCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  style: TtpStyle = 'white'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 512;
  canvas.height = 512;
  ctx.clearRect(0, 0, 512, 512);

  const safeText = (text.trim() || 'nacht').slice(0, 80);
  const lines = wrapLines(safeText, 12);
  const fontSize = Math.max(42, Math.min(84, Math.floor(320 / Math.max(lines.length, 2))));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", Impact, "Arial Black", sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#0F172A';

  if (style === 'gradient') {
    const grad = ctx.createLinearGradient(60, 60, 452, 452);
    grad.addColorStop(0, '#22C55E');
    grad.addColorStop(0.5, '#38BDF8');
    grad.addColorStop(1, '#FACC15');
    ctx.fillStyle = grad;
  } else if (style === 'gold') {
    const grad = ctx.createLinearGradient(0, 120, 0, 400);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.5, '#F59E0B');
    grad.addColorStop(1, '#B45309');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = '#FFFFFF';
  }

  const lineHeight = fontSize * 1.18;
  const startY = 256 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * lineHeight;
    ctx.strokeText(line, 256, y, 452);
    ctx.fillText(line, 256, y, 452);
  });
}

export function renderQuoteToCanvas(
  canvas: HTMLCanvasElement,
  author: string,
  text: string
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 512;
  canvas.height = 512;
  ctx.clearRect(0, 0, 512, 512);

  const safeAuthor = (author.trim() || 'nacht').slice(0, 24);
  const safeText = (text.trim() || 'Bot atualizado e rodando liso!').slice(0, 120);
  const lines = wrapLines(safeText, 24);

  const boxWidth = 448;
  const boxHeight = Math.min(432, 126 + lines.length * 36);
  const x = 32;
  const y = Math.round((512 - boxHeight) / 2);
  const r = 28;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, boxWidth, boxHeight, r);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  // Avatar badge circle
  ctx.beginPath();
  ctx.arc(x + 42, y + 44, 18, 0, Math.PI * 2);
  ctx.fillStyle = '#16A34A';
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(safeAuthor[0]?.toUpperCase() || 'N', x + 42, y + 45);

  // Author name
  ctx.fillStyle = '#4ADE80';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(safeAuthor, x + 72, y + 45, 340);

  // Message text
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '400 26px "DM Sans", sans-serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, x + 28, y + 96 + idx * 36, 392);
  });
  ctx.restore();
}

export function renderImageToCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  fit: ImageFitMode,
  withBorder: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 512;
  canvas.height = 512;
  ctx.clearRect(0, 0, 512, 512);

  ctx.save();

  if (fit === 'circle') {
    ctx.beginPath();
    ctx.arc(256, 256, 244, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  }

  if (fit === 'contain') {
    const scale = Math.min(488 / img.width, 488 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    const dx = (512 - w) / 2;
    const dy = (512 - h) / 2;
    ctx.drawImage(img, dx, dy, w, h);
  } else {
    // Cover center crop
    const scale = Math.max(512 / img.width, 512 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    const dx = (512 - w) / 2;
    const dy = (512 - h) / 2;
    ctx.drawImage(img, dx, dy, w, h);
  }

  ctx.restore();

  if (withBorder) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    if (fit === 'circle') {
      ctx.beginPath();
      ctx.arc(256, 256, 240, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeRect(5, 5, 502, 502);
    }
    ctx.restore();
  }
}

export function renderDataUrlSticker(
  mode: 'brat' | 'ttp' | 'attp' | 'qc',
  text: string,
  author = 'nacht'
): string {
  const canvas = document.createElement('canvas');
  if (mode === 'brat') {
    renderBratToCanvas(canvas, text, 'classic');
  } else if (mode === 'ttp') {
    renderTtpToCanvas(canvas, text, 'white');
  } else if (mode === 'attp') {
    renderTtpToCanvas(canvas, text, 'gradient');
  } else {
    renderQuoteToCanvas(canvas, author, text);
  }
  return canvas.toDataURL('image/webp', 0.92);
}

export function downloadCanvasSticker(
  canvas: HTMLCanvasElement,
  filename: string,
  format: 'webp' | 'png' = 'webp'
) {
  const mime = format === 'webp' ? 'image/webp' : 'image/png';
  const url = canvas.toDataURL(mime, 0.92);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.${format}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
