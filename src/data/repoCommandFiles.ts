import type { BotConfig, RepoFile } from './botTypes';

export function buildCommandRepoFiles(cfg: BotConfig): RepoFile[] {
  const stickersTs = `import { mkdirSync, unlinkSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';
import { downloadMediaMessage, type proto } from '@whiskeysockets/baileys';
import { addStickerExif, parsePackAuthor } from '../core/stickerExif.js';
import { mediaQueue } from '../core/cache.js';
import type { Command, CommandContext } from '../types.js';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

function getMediaMessage(ctx: CommandContext): {
  msg: proto.IWebMessageInfo;
  type: 'image' | 'video' | 'sticker';
} | null {
  if (ctx.msg.message?.imageMessage) return { msg: ctx.msg, type: 'image' };
  if (ctx.msg.message?.videoMessage) return { msg: ctx.msg, type: 'video' };
  if (ctx.quoted?.imageMessage) {
    return { msg: { key: ctx.msg.key, message: ctx.quoted } as proto.IWebMessageInfo, type: 'image' };
  }
  if (ctx.quoted?.videoMessage) {
    return { msg: { key: ctx.msg.key, message: ctx.quoted } as proto.IWebMessageInfo, type: 'video' };
  }
  if (ctx.quoted?.stickerMessage) {
    return { msg: { key: ctx.msg.key, message: ctx.quoted } as proto.IWebMessageInfo, type: 'sticker' };
  }
  return null;
}

async function videoToAnimatedWebp(inputBuffer: Buffer): Promise<Buffer> {
  const workDir = join(tmpdir(), 'raiden-stickers');
  mkdirSync(workDir, { recursive: true });
  const id = crypto.randomBytes(6).toString('hex');
  const inPath = join(workDir, \`\${id}.mp4\`);
  const outPath = join(workDir, \`\${id}.webp\`);

  writeFileSync(inPath, inputBuffer);

  try {
    await new Promise<void>((resolve, reject) => {
      ffmpeg(inPath)
        .outputOptions([
          '-vcodec', 'libwebp',
          '-vf', "scale='min(512,iw)':min'(512,ih)':force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=white@0.0,split [a][b]; [a] palettegen=reserve_transparent=on:transparency_color=ffffff [p]; [b][p] paletteuse",
          '-loop', '0',
          '-ss', '00:00:00',
          '-t', '00:00:08',
          '-preset', 'default',
          '-an',
          '-vsync', '0',
        ])
        .toFormat('webp')
        .save(outPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(err));
    });
    return readFileSync(outPath);
  } finally {
    try { unlinkSync(inPath); } catch {}
    try { unlinkSync(outPath); } catch {}
  }
}

async function webpToMp4(inputBuffer: Buffer): Promise<Buffer> {
  const workDir = join(tmpdir(), 'raiden-stickers');
  mkdirSync(workDir, { recursive: true });
  const id = crypto.randomBytes(6).toString('hex');
  const inPath = join(workDir, \`\${id}.webp\`);
  const outPath = join(workDir, \`\${id}.mp4\`);

  writeFileSync(inPath, inputBuffer);

  try {
    await new Promise<void>((resolve, reject) => {
      ffmpeg(inPath)
        .outputOptions(['-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2'])
        .toFormat('mp4')
        .save(outPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(err));
    });
    return readFileSync(outPath);
  } finally {
    try { unlinkSync(inPath); } catch {}
    try { unlinkSync(outPath); } catch {}
  }
}

export const stickerCommands: Command[] = [
  {
    name: 'sticker',
    aliases: ['s', 'fig', 'f'],
    category: 'STICKERS',
    description: 'Cria figurinha estática (imagem) ou animada (vídeo/GIF até 10s) com EXIF',
    usage: '[pack | autor]',
    cooldown: 3,
    async run(ctx) {
      const media = getMediaMessage(ctx);
      if (!media || media.type === 'sticker') {
        return ctx.reply(\`❌ Envie ou responda a uma *imagem* ou *vídeo curto* com *\${ctx.prefix}s*\`);
      }

      await ctx.react('🎨');
      const { pack, author } = parsePackAuthor(ctx.text);
      const buffer = (await downloadMediaMessage(media.msg, 'buffer', {})) as Buffer;

      if (media.type === 'video') {
        const seconds =
          media.msg.message?.videoMessage?.seconds || 0;
        if (seconds > 10) {
          return ctx.reply('❌ O vídeo precisa ter no máximo *10 segundos*.');
        }
        const rawWebp = await mediaQueue.add(() => videoToAnimatedWebp(buffer));
        const finalWebp = await addStickerExif(rawWebp, { pack, author });
        await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
        return;
      }

      const rawWebp = await sharp(buffer)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 85 })
        .toBuffer();
      const finalWebp = await addStickerExif(rawWebp, { pack, author });
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'scrop',
    aliases: ['figcrop', 'sc'],
    category: 'STICKERS',
    description: 'Cria figurinha quadrada 512x512 preenchida (recorte central)',
    usage: '[pack | autor]',
    cooldown: 3,
    async run(ctx) {
      const media = getMediaMessage(ctx);
      if (!media || media.type !== 'image') {
        return ctx.reply(\`❌ Envie ou responda a uma *imagem* com *\${ctx.prefix}scrop*\`);
      }
      const { pack, author } = parsePackAuthor(ctx.text);
      const buffer = (await downloadMediaMessage(media.msg, 'buffer', {})) as Buffer;
      const rawWebp = await sharp(buffer)
        .resize(512, 512, { fit: 'cover', position: 'centre' })
        .webp({ quality: 88 })
        .toBuffer();
      const finalWebp = await addStickerExif(rawWebp, { pack, author });
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'scircle',
    aliases: ['figredonda', 'circulo'],
    category: 'STICKERS',
    description: 'Cria figurinha redonda com transparência nas bordas',
    usage: '[pack | autor]',
    cooldown: 3,
    async run(ctx) {
      const media = getMediaMessage(ctx);
      if (!media || media.type !== 'image') {
        return ctx.reply(\`❌ Envie ou responda a uma *imagem* com *\${ctx.prefix}scircle*\`);
      }
      const { pack, author } = parsePackAuthor(ctx.text);
      const buffer = (await downloadMediaMessage(media.msg, 'buffer', {})) as Buffer;
      const circleMask = Buffer.from(
        '<svg width="512" height="512"><circle cx="256" cy="256" r="248" fill="#ffffff"/></svg>'
      );
      const rawWebp = await sharp(buffer)
        .resize(512, 512, { fit: 'cover', position: 'centre' })
        .composite([{ input: circleMask, blend: 'dest-in' }])
        .webp({ quality: 90 })
        .toBuffer();
      const finalWebp = await addStickerExif(rawWebp, { pack, author });
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'sanim',
    aliases: ['stickergif', 'figanimada'],
    category: 'STICKERS',
    description: 'Converte vídeo ou GIF em figurinha animada via fila ffmpeg',
    usage: '[pack | autor]',
    cooldown: 6,
    async run(ctx) {
      const media = getMediaMessage(ctx);
      if (!media || media.type !== 'video') {
        return ctx.reply(\`❌ Envie ou responda a um *vídeo/GIF* (máx 10s) com *\${ctx.prefix}sanim*\`);
      }
      await ctx.react('🎞️');
      const { pack, author } = parsePackAuthor(ctx.text);
      const buffer = (await downloadMediaMessage(media.msg, 'buffer', {})) as Buffer;
      const rawWebp = await mediaQueue.add(() => videoToAnimatedWebp(buffer));
      const finalWebp = await addStickerExif(rawWebp, { pack, author });
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'brat',
    aliases: ['figbrat'],
    category: 'STICKERS',
    description: 'Gera figurinha estilo BRAT localmente (~15ms)',
    usage: '<texto>',
    cooldown: 3,
    async run(ctx) {
      if (!ctx.text) return ctx.reply(\`❌ Escreva um texto. Ex: *\${ctx.prefix}brat ${cfg.ownerName}*\`);
      const lines = wrapLines(ctx.text.slice(0, 90).toLowerCase(), 14);
      const fontSize = Math.max(42, Math.min(86, Math.floor(330 / Math.max(lines.length, 2))));
      const startY = 256 - (lines.length - 1) * fontSize * 0.52;
      const tspans = lines
        .map((l, i) => \`<tspan x="256" y="\${Math.round(startY + i * fontSize * 1.12)}">\${escapeXml(l)}</tspan>\`)
        .join('');

      const svg = \`
        <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
          <rect width="512" height="512" fill="#8ACE00"/>
          <text font-family="Arial Narrow, Helvetica, sans-serif" font-size="\${fontSize}"
                font-weight="500" fill="#000000" text-anchor="middle" letter-spacing="-2">
            \${tspans}
          </text>
        </svg>\`;

      const rawWebp = await sharp(Buffer.from(svg)).blur(1.3).webp({ quality: 90 }).toBuffer();
      const finalWebp = await addStickerExif(rawWebp);
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'ttp',
    aliases: ['textfig'],
    category: 'STICKERS',
    description: 'Gera figurinha de texto transparente com contorno preto',
    usage: '<texto>',
    cooldown: 3,
    async run(ctx) {
      if (!ctx.text) return ctx.reply(\`❌ Use: *\${ctx.prefix}ttp Olá mundo*\`);
      const lines = wrapLines(ctx.text.slice(0, 80), 13);
      const fontSize = Math.max(42, Math.min(82, Math.floor(330 / Math.max(lines.length, 2))));
      const startY = 256 - (lines.length - 1) * fontSize * 0.55;
      const tspans = lines
        .map((l, i) => \`<tspan x="256" y="\${Math.round(startY + i * fontSize * 1.15)}">\${escapeXml(l)}</tspan>\`)
        .join('');

      const svg = \`
        <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
          <text font-family="Impact, Arial Black, sans-serif" font-size="\${fontSize}" font-weight="900"
                fill="#FFFFFF" stroke="#000000" stroke-width="10" paint-order="stroke"
                stroke-linejoin="round" text-anchor="middle">
            \${tspans}
          </text>
        </svg>\`;

      const rawWebp = await sharp(Buffer.from(svg)).webp({ quality: 92 }).toBuffer();
      const finalWebp = await addStickerExif(rawWebp);
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'attp',
    aliases: ['neonfig'],
    category: 'STICKERS',
    description: 'Gera figurinha de texto estilizado com gradiente vibrante',
    usage: '<texto>',
    cooldown: 3,
    async run(ctx) {
      if (!ctx.text) return ctx.reply(\`❌ Use: *\${ctx.prefix}attp ${cfg.botName}*\`);
      const lines = wrapLines(ctx.text.slice(0, 80), 13);
      const fontSize = Math.max(42, Math.min(80, Math.floor(320 / Math.max(lines.length, 2))));
      const startY = 256 - (lines.length - 1) * fontSize * 0.55;
      const tspans = lines
        .map((l, i) => \`<tspan x="256" y="\${Math.round(startY + i * fontSize * 1.15)}">\${escapeXml(l)}</tspan>\`)
        .join('');

      const svg = \`
        <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#22C55E"/>
              <stop offset="50%" stop-color="#38BDF8"/>
              <stop offset="100%" stop-color="#FACC15"/>
            </linearGradient>
          </defs>
          <text font-family="Arial Black, sans-serif" font-size="\${fontSize}" font-weight="900"
                fill="url(#g)" stroke="#0F172A" stroke-width="11" paint-order="stroke"
                stroke-linejoin="round" text-anchor="middle">
            \${tspans}
          </text>
        </svg>\`;

      const rawWebp = await sharp(Buffer.from(svg)).webp({ quality: 92 }).toBuffer();
      const finalWebp = await addStickerExif(rawWebp);
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'wm',
    aliases: ['take', 'roubarfig', 'renomear'],
    category: 'STICKERS',
    description: 'Renomeia o pack e autor EXIF de qualquer figurinha respondida',
    usage: '<pack> | <autor>',
    cooldown: 2,
    async run(ctx) {
      if (!ctx.quoted?.stickerMessage) {
        return ctx.reply(\`❌ Responda a uma figurinha. Ex: *\${ctx.prefix}wm ${cfg.stickerPack} | ${cfg.stickerAuthor}*\`);
      }
      const { pack, author } = parsePackAuthor(ctx.text);
      const fakeMsg = { key: ctx.msg.key, message: ctx.quoted } as proto.IWebMessageInfo;
      const buffer = (await downloadMediaMessage(fakeMsg, 'buffer', {})) as Buffer;
      const finalWebp = await addStickerExif(buffer, { pack, author });
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'toimg',
    aliases: ['paraimg'],
    category: 'STICKERS',
    description: 'Converte figurinha estática para imagem PNG',
    cooldown: 3,
    async run(ctx) {
      if (!ctx.quoted?.stickerMessage) return ctx.reply('❌ Responda a uma figurinha estática.');
      const fakeMsg = { key: ctx.msg.key, message: ctx.quoted } as proto.IWebMessageInfo;
      const buffer = (await downloadMediaMessage(fakeMsg, 'buffer', {})) as Buffer;
      const png = await sharp(buffer).png().toBuffer();
      await ctx.sock.sendMessage(ctx.jid, { image: png, caption: '✅ Figurinha convertida em imagem.' }, { quoted: ctx.msg });
    },
  },
  {
    name: 'tovideo',
    aliases: ['togif', 'paravideo'],
    category: 'STICKERS',
    description: 'Converte figurinha animada WebP em vídeo MP4',
    cooldown: 6,
    async run(ctx) {
      if (!ctx.quoted?.stickerMessage) return ctx.reply('❌ Responda a uma figurinha animada.');
      await ctx.react('🎬');
      const fakeMsg = { key: ctx.msg.key, message: ctx.quoted } as proto.IWebMessageInfo;
      const buffer = (await downloadMediaMessage(fakeMsg, 'buffer', {})) as Buffer;
      const mp4 = await mediaQueue.add(() => webpToMp4(buffer));
      await ctx.sock.sendMessage(ctx.jid, { video: mp4, gifPlayback: true, caption: '✅ Convertido!' }, { quoted: ctx.msg });
    },
  },
  {
    name: 'qc',
    aliases: ['quote', 'citar'],
    category: 'STICKERS',
    description: 'Gera figurinha estilo balão de mensagem do WhatsApp',
    usage: '<texto>',
    cooldown: 4,
    async run(ctx) {
      const content =
        ctx.text ||
        ctx.quoted?.conversation ||
        ctx.quoted?.extendedTextMessage?.text ||
        '';
      if (!content) return ctx.reply(\`❌ Escreva um texto ou responda uma mensagem com *\${ctx.prefix}qc*\`);

      const authorName = ctx.pushName.slice(0, 24);
      const lines = wrapLines(content.slice(0, 120), 26);
      const boxHeight = Math.min(440, 128 + lines.length * 36);
      const startY = Math.round((512 - boxHeight) / 2);

      const tspans = lines
        .map((l, i) => \`<tspan x="64" y="\${startY + 96 + i * 36}">\${escapeXml(l)}</tspan>\`)
        .join('');

      const svg = \`
        <svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
          <rect x="32" y="\${startY}" width="448" height="\${boxHeight}" rx="28" fill="#1E293B" stroke="#334155" stroke-width="3"/>
          <text x="64" y="\${startY + 50}" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="700" fill="#4ADE80">
            \${escapeXml(authorName)}
          </text>
          <text font-family="Helvetica, Arial, sans-serif" font-size="28" fill="#F8FAFC">
            \${tspans}
          </text>
        </svg>\`;

      const rawWebp = await sharp(Buffer.from(svg)).webp({ quality: 92 }).toBuffer();
      const finalWebp = await addStickerExif(rawWebp);
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
  {
    name: 'emojimix',
    aliases: ['emix'],
    category: 'STICKERS',
    description: 'Combina dois emojis em uma figurinha (ex: .emojimix 😀+😎)',
    usage: '😀+😎',
    cooldown: 4,
    async run(ctx) {
      const parts = ctx.text.split('+').map((s) => s.trim()).filter(Boolean);
      if (parts.length !== 2) return ctx.reply(\`❌ Use: *\${ctx.prefix}emojimix 😀+😎*\`);
      const toCode = (emoji: string) =>
        [...emoji].map((c) => c.codePointAt(0)!.toString(16)).filter((h) => h !== 'fe0f').join('-');
      const u1 = toCode(parts[0]);
      const u2 = toCode(parts[1]);
      const url = \`https://emojik.vercel.app/s/\${u1}_\${u2}?size=512\`;
      const res = await fetch(url);
      if (!res.ok) return ctx.reply('❌ Combinação de emojis não encontrada.');
      const buf = Buffer.from(await res.arrayBuffer());
      const rawWebp = await sharp(buf).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90 }).toBuffer();
      const finalWebp = await addStickerExif(rawWebp);
      await ctx.sock.sendMessage(ctx.jid, { sticker: finalWebp }, { quoted: ctx.msg });
    },
  },
];
`;

  const mainTs = `import os from 'node:os';
import { config } from '../config.js';
import { registry } from '../core/registry.js';
import { botStats } from '../core/cache.js';
import { db, getOrCreateGroup } from '../database.js';
import type { Command } from '../types.js';

function formatUptime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return \`\${d}d \${h}h \${m}m \${sec}s\`;
}

export const mainCommands: Command[] = [
  {
    name: 'menu',
    aliases: ['comandos', 'cmds'],
    category: 'MAIN',
    description: 'Exibe todos os comandos disponíveis por categoria',
    async run(ctx) {
      const grouped = registry.byCategory();
      const filterCat = ctx.args[0]?.toUpperCase();
      let out = \`⚡ *\${config.botName}* — *\${registry.count()} comandos*\\n\`;
      out += \`👑 Dono: *\${config.ownerName}* | Prefixo: *\${ctx.prefix}*\\n\`;
      out += \`💡 Use *\${ctx.prefix}help <comando>* para ver detalhes.\\n\\n\`;

      for (const [cat, cmds] of Object.entries(grouped)) {
        if (!cmds.length) continue;
        if (filterCat && cat !== filterCat) continue;
        out += \`╭─「 *\${cat}* (\${cmds.length}) 」\\n\`;
        out += \`│ \${cmds.map((c) => \`\\\`\${ctx.prefix}\${c.name}\\\`\`).join(', ')}\\n\`;
        out += \`╰──────────\\n\\n\`;
      }
      await ctx.reply(out.trim());
    },
  },
  {
    name: 'help',
    aliases: ['ajuda'],
    category: 'MAIN',
    description: 'Mostra detalhes de um comando específico',
    usage: '<comando>',
    async run(ctx) {
      if (!ctx.args[0]) return ctx.reply(\`Use: *\${ctx.prefix}help <comando>*\`);
      const cmd = registry.get(ctx.args[0]);
      if (!cmd) return ctx.reply('❌ Comando não encontrado.');
      await ctx.reply(
        \`📖 *Comando:* \${ctx.prefix}\${cmd.name}\\n\` +
        \`📂 *Categoria:* \${cmd.category}\\n\` +
        \`📝 *Descrição:* \${cmd.description}\\n\` +
        \`🔁 *Aliases:* \${cmd.aliases?.join(', ') || 'Nenhum'}\\n\` +
        \`💡 *Uso:* \${ctx.prefix}\${cmd.name} \${cmd.usage || ''}\\n\` +
        \`⏳ *Cooldown:* \${cmd.cooldown ?? 2}s\`
      );
    },
  },
  {
    name: 'ping',
    aliases: ['p', 'speed'],
    category: 'MAIN',
    description: 'Mede a latência real do bot',
    cooldown: 1,
    async run(ctx) {
      const t0 = performance.now();
      await ctx.react('⚡');
      const ms = (performance.now() - t0).toFixed(1);
      await ctx.reply(\`🏓 *Pong!* Latência: *\${ms}ms*\`);
    },
  },
  {
    name: 'status',
    aliases: ['info', 'botinfo'],
    category: 'MAIN',
    description: 'Mostra uso de RAM, uptime, dono e estatísticas do servidor',
    async run(ctx) {
      const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
      const totalMem = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
      const users = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
      await ctx.reply(
        \`📊 *Status — \${config.botName}*\\n\\n\` +
        \`👑 *Dono:* \${config.ownerName}\\n\` +
        \`⏱️ *Uptime:* \${formatUptime(Date.now() - botStats.startedAt)}\\n\` +
        \`🧠 *RAM:* \${mem} MB / \${totalMem} GB\\n\` +
        \`⚙️ *Node.js:* \${process.version}\\n\` +
        \`💬 *Msgs processadas:* \${botStats.messagesProcessed}\\n\` +
        \`⚡ *Comandos executados:* \${botStats.commandsExecuted}\\n\` +
        \`👥 *Usuários no DB:* \${users}\\n\` +
        \`📦 *Total de comandos:* \${registry.count()}\`
      );
    },
  },
  {
    name: 'uptime',
    category: 'MAIN',
    description: 'Mostra há quanto tempo o bot está online',
    async run(ctx) {
      await ctx.reply(\`⏱️ Online há *\${formatUptime(Date.now() - botStats.startedAt)}*\`);
    },
  },
  {
    name: 'owner',
    aliases: ['criador', 'dev', 'dono'],
    category: 'MAIN',
    description: 'Mostra nome e contato oficial do dono do bot',
    async run(ctx) {
      const list = config.owners.map((n) => \`• wa.me/\${n}\`).join('\\n') || 'Não configurado';
      await ctx.reply(\`👑 *Dono do Bot:* \${config.ownerName}\\n\\n📱 *Contato:*\\n\${list}\`);
    },
  },
  {
    name: 'prefix',
    category: 'MAIN',
    description: 'Altera o prefixo do bot neste grupo',
    usage: '<novo_prefixo>',
    groupOnly: true,
    adminOnly: true,
    async run(ctx) {
      const p = ctx.args[0];
      if (!p || p.length > 3) return ctx.reply('❌ Informe um prefixo de 1 a 3 caracteres.');
      getOrCreateGroup(ctx.jid);
      db.prepare('UPDATE groups SET prefix = ? WHERE jid = ?').run(p, ctx.jid);
      await ctx.reply(\`✅ Prefixo do grupo alterado para: *\${p}*\`);
    },
  },
  {
    name: 'stats',
    category: 'MAIN',
    description: 'Resumo rápido do banco de dados',
    async run(ctx) {
      const u = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
      const g = (db.prepare('SELECT COUNT(*) as c FROM groups').get() as { c: number }).c;
      const n = (db.prepare('SELECT COUNT(*) as c FROM notes').get() as { c: number }).c;
      await ctx.reply(\`📈 *Estatísticas DB*\\n• Usuários: \${u}\\n• Grupos: \${g}\\n• Notas salvas: \${n}\`);
    },
  },
];
`;

  const adminTs = `import { db, getOrCreateGroup, removeMute, setMute } from '../database.js';
import { groupCache } from '../core/cache.js';
import type { Command, CommandContext } from '../types.js';

function getTarget(ctx: CommandContext): string | null {
  if (ctx.mentioned[0]) return ctx.mentioned[0];
  if (ctx.quotedSender) return ctx.quotedSender;
  const num = ctx.args[0]?.replace(/\\D/g, '');
  if (num && num.length >= 10) return \`\${num}@s.whatsapp.net\`;
  return null;
}

export const adminCommands: Command[] = [
  {
    name: 'kick',
    aliases: ['ban', 'remover'],
    category: 'ADMIN',
    description: 'Remove um membro do grupo',
    usage: '@usuario',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const target = getTarget(ctx);
      if (!target) return ctx.reply('❌ Mencione ou responda a quem deseja remover.');
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [target], 'remove');
      groupCache.delete(ctx.jid);
      await ctx.reply(\`👢 @\${target.split('@')[0]} foi removido.\`, [target]);
    },
  },
  {
    name: 'add',
    category: 'ADMIN',
    description: 'Adiciona um número ao grupo',
    usage: '5511999999999',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const num = ctx.args[0]?.replace(/\\D/g, '');
      if (!num) return ctx.reply('❌ Informe o número com DDI+DDD.');
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [\`\${num}@s.whatsapp.net\`], 'add');
      await ctx.reply(\`✅ Tentativa de adição enviada para \${num}.\`);
    },
  },
  {
    name: 'promote',
    aliases: ['promover'],
    category: 'ADMIN',
    description: 'Promove um membro a administrador',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const target = getTarget(ctx);
      if (!target) return ctx.reply('❌ Mencione ou responda ao usuário.');
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [target], 'promote');
      groupCache.delete(ctx.jid);
      await ctx.reply(\`⬆️ @\${target.split('@')[0]} agora é admin!\`, [target]);
    },
  },
  {
    name: 'demote',
    aliases: ['rebaixar'],
    category: 'ADMIN',
    description: 'Remove o cargo de admin de um membro',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const target = getTarget(ctx);
      if (!target) return ctx.reply('❌ Mencione ou responda ao usuário.');
      await ctx.sock.groupParticipantsUpdate(ctx.jid, [target], 'demote');
      groupCache.delete(ctx.jid);
      await ctx.reply(\`⬇️ @\${target.split('@')[0]} não é mais admin.\`, [target]);
    },
  },
  {
    name: 'open',
    aliases: ['abrir'],
    category: 'ADMIN',
    description: 'Abre o grupo para todos enviarem mensagens',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      await ctx.sock.groupSettingUpdate(ctx.jid, 'not_announcement');
      await ctx.reply('🔓 Grupo aberto! Todos podem conversar.');
    },
  },
  {
    name: 'close',
    aliases: ['fechar'],
    category: 'ADMIN',
    description: 'Fecha o grupo apenas para administradores',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      await ctx.sock.groupSettingUpdate(ctx.jid, 'announcement');
      await ctx.reply('🔒 Grupo fechado! Apenas admins podem enviar mensagens.');
    },
  },
  {
    name: 'link',
    category: 'ADMIN',
    description: 'Obtém o link de convite do grupo',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const code = await ctx.sock.groupInviteCode(ctx.jid);
      await ctx.reply(\`🔗 https://chat.whatsapp.com/\${code}\`);
    },
  },
  {
    name: 'revoke',
    category: 'ADMIN',
    description: 'Revoga e gera um novo link de convite',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const code = await ctx.sock.groupRevokeInvite(ctx.jid);
      await ctx.reply(\`♻️ Novo link: https://chat.whatsapp.com/\${code}\`);
    },
  },
  {
    name: 'tagall',
    aliases: ['todos'],
    category: 'ADMIN',
    description: 'Marca todos os membros do grupo',
    cooldown: 15,
    groupOnly: true, adminOnly: true,
    async run(ctx) {
      const members = ctx.groupMeta!.participants.map((p) => p.id);
      const header = ctx.text ? \`📢 *\${ctx.text}*\\n\\n\` : '📢 *Atenção todos!*\\n\\n';
      const list = members.map((m) => \`• @\${m.split('@')[0]}\`).join('\\n');
      await ctx.reply(header + list, members);
    },
  },
  {
    name: 'hidetag',
    aliases: ['ht'],
    category: 'ADMIN',
    description: 'Envia aviso marcando todos de forma oculta',
    cooldown: 10,
    groupOnly: true, adminOnly: true,
    async run(ctx) {
      const members = ctx.groupMeta!.participants.map((p) => p.id);
      await ctx.sock.sendMessage(ctx.jid, { text: ctx.text || '📢 Aviso!', mentions: members });
    },
  },
  {
    name: 'mute',
    aliases: ['silenciar'],
    category: 'ADMIN',
    description: 'Silencia um membro por X minutos (padrão 10m)',
    usage: '@usuario [minutos]',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const target = getTarget(ctx);
      if (!target) return ctx.reply('❌ Mencione ou responda ao usuário.');
      const mins = Math.max(1, Math.min(1440, parseInt(ctx.args.find((a) => /^\\d+$/.test(a)) || '10')));
      setMute(ctx.jid, target, mins * 60_000);
      await ctx.reply(\`🔇 @\${target.split('@')[0]} silenciado por *\${mins} minuto(s)*.\`, [target]);
    },
  },
  {
    name: 'unmute',
    aliases: ['dessilenciar'],
    category: 'ADMIN',
    description: 'Remove o silenciamento de um membro',
    groupOnly: true, adminOnly: true,
    async run(ctx) {
      const target = getTarget(ctx);
      if (!target) return ctx.reply('❌ Mencione ou responda ao usuário.');
      removeMute(ctx.jid, target);
      await ctx.reply(\`🔊 @\${target.split('@')[0]} pode falar novamente.\`, [target]);
    },
  },
  {
    name: 'warn',
    aliases: ['advertir'],
    category: 'ADMIN',
    description: 'Dá uma advertência (3 warns = expulsão automática)',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const target = getTarget(ctx);
      if (!target) return ctx.reply('❌ Mencione ou responda ao usuário.');
      const row = db
        .prepare('SELECT count FROM warnings WHERE group_jid = ? AND user_jid = ?')
        .get(ctx.jid, target) as { count: number } | undefined;
      const count = (row?.count || 0) + 1;
      db.prepare('INSERT OR REPLACE INTO warnings (group_jid, user_jid, count) VALUES (?, ?, ?)').run(ctx.jid, target, count);

      if (count >= 3) {
        db.prepare('DELETE FROM warnings WHERE group_jid = ? AND user_jid = ?').run(ctx.jid, target);
        await ctx.sock.groupParticipantsUpdate(ctx.jid, [target], 'remove');
        await ctx.reply(\`🚨 @\${target.split('@')[0]} atingiu 3/3 advertências e foi removido!\`, [target]);
      } else {
        await ctx.reply(\`⚠️ @\${target.split('@')[0]} recebeu uma advertência (*\${count}/3*).\`, [target]);
      }
    },
  },
  {
    name: 'resetwarns',
    category: 'ADMIN',
    description: 'Zera advertências de um membro',
    groupOnly: true, adminOnly: true,
    async run(ctx) {
      const target = getTarget(ctx);
      if (!target) return ctx.reply('❌ Mencione ou responda ao usuário.');
      db.prepare('DELETE FROM warnings WHERE group_jid = ? AND user_jid = ?').run(ctx.jid, target);
      await ctx.reply(\`✅ Advertências de @\${target.split('@')[0]} zeradas.\`, [target]);
    },
  },
  {
    name: 'antilink',
    category: 'ADMIN',
    description: 'Ativa/desativa bloqueio de links no grupo',
    usage: 'on | off',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      const g = getOrCreateGroup(ctx.jid);
      const next = ctx.args[0] === 'on' ? 1 : ctx.args[0] === 'off' ? 0 : g.antilink ? 0 : 1;
      db.prepare('UPDATE groups SET antilink = ? WHERE jid = ?').run(next, ctx.jid);
      await ctx.reply(\`🛡️ Anti-link *\${next ? 'ATIVADO' : 'DESATIVADO'}*.\`);
    },
  },
  {
    name: 'welcome',
    category: 'ADMIN',
    description: 'Ativa/desativa mensagem de boas-vindas',
    groupOnly: true, adminOnly: true,
    async run(ctx) {
      const g = getOrCreateGroup(ctx.jid);
      const next = ctx.args[0] === 'on' ? 1 : ctx.args[0] === 'off' ? 0 : g.welcome ? 0 : 1;
      db.prepare('UPDATE groups SET welcome = ? WHERE jid = ?').run(next, ctx.jid);
      await ctx.reply(\`👋 Boas-vindas *\${next ? 'ATIVADAS' : 'DESATIVADAS'}*.\`);
    },
  },
  {
    name: 'onlyadmin',
    category: 'ADMIN',
    description: 'Restringe comandos do bot apenas para admins',
    groupOnly: true, adminOnly: true,
    async run(ctx) {
      const g = getOrCreateGroup(ctx.jid);
      const next = g.only_admin ? 0 : 1;
      db.prepare('UPDATE groups SET only_admin = ? WHERE jid = ?').run(next, ctx.jid);
      await ctx.reply(\`🔐 Modo Somente Admins *\${next ? 'ATIVADO' : 'DESATIVADO'}*.\`);
    },
  },
  {
    name: 'setname',
    aliases: ['setdesc'],
    category: 'ADMIN',
    description: 'Altera o nome (.setname) ou descrição (.setdesc) do grupo',
    groupOnly: true, adminOnly: true, botAdminOnly: true,
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Informe o novo texto.');
      if (ctx.usedCommand.includes('desc')) {
        await ctx.sock.groupUpdateDescription(ctx.jid, ctx.text);
        await ctx.reply('✅ Descrição do grupo atualizada.');
      } else {
        await ctx.sock.groupUpdateSubject(ctx.jid, ctx.text);
        await ctx.reply('✅ Nome do grupo atualizado.');
      }
      groupCache.delete(ctx.jid);
    },
  },
];
`;

  const economyTs = `import { db, getOrCreateUser } from '../database.js';
import type { Command } from '../types.js';

const SHOP_ITEMS = [
  { id: 'picareta', name: '⛏️ Picareta de Ferro', price: 500, desc: 'Bônus no .mine' },
  { id: 'vara', name: '🎣 Vara Profissional', price: 400, desc: 'Bônus no .fish' },
  { id: 'escudo', name: '🛡️ Cadeado Anti-Roubo', price: 1200, desc: 'Reduz chance de ser roubado' },
  { id: 'anel', name: '💍 Anel de Diamante', price: 2500, desc: 'Item de luxo para casamentos' },
  { id: 'vip', name: '👑 Medalha VIP', price: 10000, desc: 'Ostentação no perfil' },
];

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const fmt = (n: number) => \`$\${n.toLocaleString('pt-BR')}\`;

function updateBal(jid: string, walletDelta: number, bankDelta = 0) {
  db.prepare('UPDATE users SET wallet = wallet + ?, bank = bank + ? WHERE jid = ?').run(walletDelta, bankDelta, jid);
}

export const economyCommands: Command[] = [
  {
    name: 'balance',
    aliases: ['bal', 'saldo', 'carteira'],
    category: 'ECONOMY',
    description: 'Mostra seu saldo na carteira e no banco',
    async run(ctx) {
      const target = ctx.mentioned[0] || ctx.quotedSender || ctx.sender;
      const u = getOrCreateUser(target);
      await ctx.reply(
        \`💰 *Saldo de @\${target.split('@')[0]}*\\n\` +
        \`👛 Carteira: *\${fmt(u.wallet)}*\\n\` +
        \`🏦 Banco: *\${fmt(u.bank)}*\\n\` +
        \`💎 Total: *\${fmt(u.wallet + u.bank)}*\`,
        [target]
      );
    },
  },
  {
    name: 'daily',
    aliases: ['diario'],
    category: 'ECONOMY',
    description: 'Resgata recompensa diária',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender, ctx.pushName);
      const wait = 86_400_000 - (Date.now() - u.last_daily);
      if (wait > 0) return ctx.reply(\`⏳ Volte em *\${Math.ceil(wait / 3_600_000)}h* para o próximo daily.\`);
      const reward = rand(300, 600);
      db.prepare('UPDATE users SET wallet = wallet + ?, last_daily = ? WHERE jid = ?').run(reward, Date.now(), ctx.sender);
      await ctx.reply(\`🎁 Você recebeu *\${fmt(reward)}* no seu daily!\`);
    },
  },
  {
    name: 'weekly',
    aliases: ['semanal'],
    category: 'ECONOMY',
    description: 'Resgata recompensa semanal',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender, ctx.pushName);
      const wait = 7 * 86_400_000 - (Date.now() - u.last_weekly);
      if (wait > 0) return ctx.reply(\`⏳ Volte em *\${Math.ceil(wait / 86_400_000)} dia(s)*.\`);
      const reward = rand(1800, 3500);
      db.prepare('UPDATE users SET wallet = wallet + ?, last_weekly = ? WHERE jid = ?').run(reward, Date.now(), ctx.sender);
      await ctx.reply(\`📦 Bônus semanal coletado: *\${fmt(reward)}*!\`);
    },
  },
  {
    name: 'work',
    aliases: ['trabalhar'],
    category: 'ECONOMY',
    description: 'Trabalha para ganhar dinheiro',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender, ctx.pushName);
      const wait = 300_000 - (Date.now() - u.last_work);
      if (wait > 0) return ctx.reply(\`⏳ Descanse mais *\${Math.ceil(wait / 1000)}s* antes de trabalhar.\`);
      const jobs = ['programou um bot', 'entregou pizzas', 'editou vídeos', 'fez freelance de design', 'consertou PCs'];
      const gain = rand(80, 260);
      db.prepare('UPDATE users SET wallet = wallet + ?, last_work = ? WHERE jid = ?').run(gain, Date.now(), ctx.sender);
      await ctx.reply(\`💼 Você \${jobs[rand(0, jobs.length - 1)]} e ganhou *\${fmt(gain)}*!\`);
    },
  },
  {
    name: 'mine',
    aliases: ['minerar'],
    category: 'ECONOMY',
    description: 'Minera minérios raros',
    cooldown: 30,
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender, ctx.pushName);
      const inv = JSON.parse(u.inventory || '{}');
      const bonus = inv.picareta ? 1.6 : 1;
      const ores = [
        { name: 'Carvão 🪨', val: 40 },
        { name: 'Ferro ⛓️', val: 110 },
        { name: 'Ouro 🪙', val: 250 },
        { name: 'Diamante 💎', val: 600 },
      ];
      const pick = ores[Math.random() < 0.08 ? 3 : Math.random() < 0.25 ? 2 : Math.random() < 0.6 ? 1 : 0];
      const gain = Math.round(pick.val * bonus);
      updateBal(ctx.sender, gain);
      await ctx.reply(\`⛏️ Você minerou *\${pick.name}* e vendeu por *\${fmt(gain)}*!\`);
    },
  },
  {
    name: 'fish',
    aliases: ['pescar'],
    category: 'ECONOMY',
    description: 'Pesca peixes e tesouros',
    cooldown: 25,
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender, ctx.pushName);
      const inv = JSON.parse(u.inventory || '{}');
      const bonus = inv.vara ? 1.5 : 1;
      const catches = [
        { name: 'Bota Velha 🥾', val: 10 },
        { name: 'Sardinha 🐟', val: 65 },
        { name: 'Salmão 🐠', val: 170 },
        { name: 'Baú Submerso 🧰', val: 500 },
      ];
      const item = catches[rand(0, catches.length - 1)];
      const gain = Math.round(item.val * bonus);
      updateBal(ctx.sender, gain);
      await ctx.reply(\`🎣 Você pescou *\${item.name}* e ganhou *\${fmt(gain)}*!\`);
    },
  },
  {
    name: 'crime',
    category: 'ECONOMY',
    description: 'Arrisca um crime por recompensa alta (pode dar errado)',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender, ctx.pushName);
      const wait = 600_000 - (Date.now() - u.last_crime);
      if (wait > 0) return ctx.reply(\`🚓 A polícia está de olho! Espere *\${Math.ceil(wait / 60_000)}m*.\`);
      const success = Math.random() < 0.55;
      if (success) {
        const gain = rand(300, 800);
        db.prepare('UPDATE users SET wallet = wallet + ?, last_crime = ? WHERE jid = ?').run(gain, Date.now(), ctx.sender);
        await ctx.reply(\`🕵️ Golpe bem-sucedido! Você lucrou *\${fmt(gain)}*.\`);
      } else {
        const fine = Math.min(u.wallet, rand(150, 400));
        db.prepare('UPDATE users SET wallet = wallet - ?, last_crime = ? WHERE jid = ?').run(fine, Date.now(), ctx.sender);
        await ctx.reply(\`🚔 Você foi pego e pagou *\${fmt(fine)}* de fiança!\`);
      }
    },
  },
  {
    name: 'rob',
    aliases: ['roubar'],
    category: 'ECONOMY',
    description: 'Tenta roubar a carteira de outro usuário',
    usage: '@usuario',
    groupOnly: true,
    async run(ctx) {
      const target = ctx.mentioned[0] || ctx.quotedSender;
      if (!target || target === ctx.sender) return ctx.reply('❌ Mencione outra pessoa.');
      const robber = getOrCreateUser(ctx.sender, ctx.pushName);
      const victim = getOrCreateUser(target);
      const wait = 900_000 - (Date.now() - robber.last_rob);
      if (wait > 0) return ctx.reply(\`⏳ Aguarde *\${Math.ceil(wait / 60_000)}m* para tentar outro roubo.\`);
      if (victim.wallet < 100) return ctx.reply('😅 A vítima está sem dinheiro na carteira.');

      const inv = JSON.parse(victim.inventory || '{}');
      const chance = inv.escudo ? 0.25 : 0.5;
      db.prepare('UPDATE users SET last_rob = ? WHERE jid = ?').run(Date.now(), ctx.sender);

      if (Math.random() < chance) {
        const stolen = Math.floor(victim.wallet * (rand(15, 35) / 100));
        updateBal(ctx.sender, stolen);
        updateBal(target, -stolen);
        await ctx.reply(\`🥷 Você roubou *\${fmt(stolen)}* de @\${target.split('@')[0]}!\`, [target]);
      } else {
        const fine = Math.min(robber.wallet, 200);
        updateBal(ctx.sender, -fine);
        await ctx.reply(\`🚨 Roubo falhou! Você perdeu *\${fmt(fine)}* na fuga.\`);
      }
    },
  },
  {
    name: 'deposit',
    aliases: ['dep'],
    category: 'ECONOMY',
    description: 'Deposita dinheiro da carteira no banco',
    usage: '<valor | all>',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender);
      const amt = ctx.args[0] === 'all' ? u.wallet : parseInt(ctx.args[0] || '0');
      if (!amt || amt <= 0 || amt > u.wallet) return ctx.reply('❌ Valor inválido ou saldo insuficiente.');
      updateBal(ctx.sender, -amt, amt);
      await ctx.reply(\`🏦 Depositado *\${fmt(amt)}* no banco.\`);
    },
  },
  {
    name: 'withdraw',
    aliases: ['wd', 'sacar'],
    category: 'ECONOMY',
    description: 'Saca dinheiro do banco para a carteira',
    usage: '<valor | all>',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender);
      const amt = ctx.args[0] === 'all' ? u.bank : parseInt(ctx.args[0] || '0');
      if (!amt || amt <= 0 || amt > u.bank) return ctx.reply('❌ Valor inválido ou saldo bancário insuficiente.');
      updateBal(ctx.sender, amt, -amt);
      await ctx.reply(\`👛 Sacado *\${fmt(amt)}* para a carteira.\`);
    },
  },
  {
    name: 'pay',
    aliases: ['pix', 'transferir'],
    category: 'ECONOMY',
    description: 'Transfere dinheiro para outro usuário',
    usage: '@usuario <valor>',
    async run(ctx) {
      const target = ctx.mentioned[0] || ctx.quotedSender;
      const amt = parseInt(ctx.args.find((a) => /^\\d+$/.test(a)) || '0');
      if (!target || target === ctx.sender || amt <= 0) return ctx.reply('❌ Use: .pay @usuario <valor>');
      const u = getOrCreateUser(ctx.sender);
      if (u.wallet < amt) return ctx.reply('❌ Saldo insuficiente na carteira.');
      getOrCreateUser(target);
      updateBal(ctx.sender, -amt);
      updateBal(target, amt);
      await ctx.reply(\`💸 Você transferiu *\${fmt(amt)}* para @\${target.split('@')[0]}!\`, [target]);
    },
  },
  {
    name: 'bet',
    aliases: ['apostar'],
    category: 'ECONOMY',
    description: 'Aposta um valor (50% de chance de dobrar)',
    usage: '<valor>',
    cooldown: 5,
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender);
      const amt = ctx.args[0] === 'all' ? u.wallet : parseInt(ctx.args[0] || '0');
      if (!amt || amt <= 0 || amt > u.wallet) return ctx.reply('❌ Informe um valor válido.');
      const win = Math.random() < 0.48;
      updateBal(ctx.sender, win ? amt : -amt);
      await ctx.reply(win ? \`🎉 Você ganhou *\${fmt(amt)}*!\` : \`💀 Você perdeu *\${fmt(amt)}*!\`);
    },
  },
  {
    name: 'slots',
    aliases: ['cassino'],
    category: 'ECONOMY',
    description: 'Joga no caça-níquel',
    usage: '<valor>',
    cooldown: 5,
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender);
      const amt = parseInt(ctx.args[0] || '50');
      if (!amt || amt <= 0 || amt > u.wallet) return ctx.reply('❌ Saldo insuficiente.');
      const icons = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'];
      const r = [icons[rand(0, 5)], icons[rand(0, 5)], icons[rand(0, 5)]];
      let mult = -1;
      if (r[0] === r[1] && r[1] === r[2]) mult = r[0] === '7️⃣' ? 8 : 4;
      else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) mult = 1;
      const delta = amt * mult;
      updateBal(ctx.sender, delta);
      await ctx.reply(\`🎰 [ \${r.join(' | ')} ]\\n\${delta > 0 ? \`🏆 Ganhou *\${fmt(delta)}*!\` : \`💸 Perdeu *\${fmt(amt)}*.\`}\`);
    },
  },
  {
    name: 'coinflip',
    aliases: ['cf', 'moeda'],
    category: 'ECONOMY',
    description: 'Cara ou coroa valendo dinheiro',
    usage: '<cara|coroa> <valor>',
    cooldown: 4,
    async run(ctx) {
      const choice = ctx.args[0]?.toLowerCase();
      const amt = parseInt(ctx.args[1] || '0');
      if (!['cara', 'coroa'].includes(choice || '') || amt <= 0) return ctx.reply('❌ Use: .cf cara 100');
      const u = getOrCreateUser(ctx.sender);
      if (u.wallet < amt) return ctx.reply('❌ Saldo insuficiente.');
      const result = Math.random() < 0.5 ? 'cara' : 'coroa';
      const win = choice === result;
      updateBal(ctx.sender, win ? amt : -amt);
      await ctx.reply(\`🪙 Deu *\${result.toUpperCase()}*! Você \${win ? \`ganhou *\${fmt(amt)}*\` : \`perdeu *\${fmt(amt)}*\`}.\`);
    },
  },
  {
    name: 'shop',
    aliases: ['loja'],
    category: 'ECONOMY',
    description: 'Mostra os itens disponíveis na loja',
    async run(ctx) {
      const text = SHOP_ITEMS.map((i) => \`• *\${i.name}* (\\\`\${i.id}\\\`) — *\${fmt(i.price)}*\\n  _\${i.desc}_\`).join('\\n\\n');
      await ctx.reply(\`🛒 *Loja \${ctx.prefix}buy <id>*\\n\\n\${text}\`);
    },
  },
  {
    name: 'buy',
    aliases: ['comprar'],
    category: 'ECONOMY',
    description: 'Compra um item da loja',
    usage: '<id>',
    async run(ctx) {
      const item = SHOP_ITEMS.find((i) => i.id === ctx.args[0]?.toLowerCase());
      if (!item) return ctx.reply('❌ Item não encontrado. Veja \`.shop\`');
      const u = getOrCreateUser(ctx.sender);
      if (u.wallet < item.price) return ctx.reply('❌ Dinheiro insuficiente na carteira.');
      const inv = JSON.parse(u.inventory || '{}');
      inv[item.id] = (inv[item.id] || 0) + 1;
      db.prepare('UPDATE users SET wallet = wallet - ?, inventory = ? WHERE jid = ?').run(item.price, JSON.stringify(inv), ctx.sender);
      await ctx.reply(\`🛍️ Você comprou *\${item.name}* por *\${fmt(item.price)}*!\`);
    },
  },
  {
    name: 'inventory',
    aliases: ['inv', 'mochila'],
    category: 'ECONOMY',
    description: 'Exibe seus itens comprados',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender);
      const inv = JSON.parse(u.inventory || '{}') as Record<string, number>;
      const entries = Object.entries(inv).filter(([, q]) => q > 0);
      if (!entries.length) return ctx.reply('🎒 Sua mochila está vazia.');
      const list = entries.map(([id, q]) => {
        const meta = SHOP_ITEMS.find((i) => i.id === id);
        return \`• \${meta?.name || id}: *x\${q}*\`;
      }).join('\\n');
      await ctx.reply(\`🎒 *Seu Inventário:*\\n\\n\${list}\`);
    },
  },
  {
    name: 'leaderboard',
    aliases: ['top', 'ranking'],
    category: 'ECONOMY',
    description: 'Top 10 mais ricos do bot',
    async run(ctx) {
      const rows = db
        .prepare('SELECT jid, name, (wallet + bank) as total FROM users ORDER BY total DESC LIMIT 10')
        .all() as { jid: string; name: string; total: number }[];
      const lines = rows.map((r, i) => \`\${i + 1}. *\${r.name || r.jid.split('@')[0]}* — \${fmt(r.total)}\`);
      await ctx.reply(\`🏆 *Top 10 Mais Ricos*\\n\\n\${lines.join('\\n')}\`);
    },
  },
];
`;

  const profileTs = `import { db, getOrCreateUser } from '../database.js';
import type { Command } from '../types.js';

export const profileCommands: Command[] = [
  {
    name: 'profile',
    aliases: ['perfil', 'me'],
    category: 'PROFILE',
    description: 'Exibe seu perfil completo',
    async run(ctx) {
      const target = ctx.mentioned[0] || ctx.quotedSender || ctx.sender;
      const u = getOrCreateUser(target);
      const partner = u.partner ? \`@\${u.partner.split('@')[0]}\` : 'Solteiro(a)';
      const mentions = u.partner ? [target, u.partner] : [target];
      await ctx.reply(
        \`🪪 *Perfil de @\${target.split('@')[0]}*\\n\\n\` +
        \`⭐ *Nível:* \${u.level} (\${u.xp} XP)\\n\` +
        \`💰 *Patrimônio:* $\${(u.wallet + u.bank).toLocaleString('pt-BR')}\\n\` +
        \`💍 *Estado Civil:* \${partner}\\n\` +
        \`🎂 *Aniversário:* \${u.birthday}\\n\` +
        \`⚧️ *Gênero:* \${u.gender}\\n\` +
        \`📝 *Bio:* \${u.bio}\`,
        mentions
      );
    },
  },
  {
    name: 'setbio',
    category: 'PROFILE',
    description: 'Define sua biografia',
    usage: '<texto>',
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Escreva sua bio.');
      getOrCreateUser(ctx.sender);
      db.prepare('UPDATE users SET bio = ? WHERE jid = ?').run(ctx.text.slice(0, 120), ctx.sender);
      await ctx.reply('✅ Biografia atualizada!');
    },
  },
  {
    name: 'setbday',
    aliases: ['aniversario'],
    category: 'PROFILE',
    description: 'Define sua data de aniversário',
    usage: 'DD/MM',
    async run(ctx) {
      if (!/^\\d{2}\\/\\d{2}(\\/\\d{4})?$/.test(ctx.text)) return ctx.reply('❌ Use o formato DD/MM (ex: 15/08).');
      getOrCreateUser(ctx.sender);
      db.prepare('UPDATE users SET birthday = ? WHERE jid = ?').run(ctx.text, ctx.sender);
      await ctx.reply(\`🎂 Aniversário definido para *\${ctx.text}*!\`);
    },
  },
  {
    name: 'setgender',
    aliases: ['genero'],
    category: 'PROFILE',
    description: 'Define seu gênero no perfil',
    usage: '<texto>',
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Informe seu gênero.');
      getOrCreateUser(ctx.sender);
      db.prepare('UPDATE users SET gender = ? WHERE jid = ?').run(ctx.text.slice(0, 25), ctx.sender);
      await ctx.reply('✅ Gênero atualizado!');
    },
  },
  {
    name: 'marry',
    aliases: ['casar'],
    category: 'PROFILE',
    description: 'Casa com alguém mencionado',
    usage: '@usuario',
    groupOnly: true,
    async run(ctx) {
      const target = ctx.mentioned[0] || ctx.quotedSender;
      if (!target || target === ctx.sender) return ctx.reply('❌ Mencione alguém para casar.');
      const a = getOrCreateUser(ctx.sender);
      const b = getOrCreateUser(target);
      if (a.partner || b.partner) return ctx.reply('💔 Um de vocês já está casado!');
      db.prepare('UPDATE users SET partner = ? WHERE jid = ?').run(target, ctx.sender);
      db.prepare('UPDATE users SET partner = ? WHERE jid = ?').run(ctx.sender, target);
      await ctx.reply(\`💍 Parabéns! @\${ctx.senderNumber} e @\${target.split('@')[0]} agora estão casados!\`, [ctx.sender, target]);
    },
  },
  {
    name: 'divorce',
    aliases: ['divorciar'],
    category: 'PROFILE',
    description: 'Finaliza seu casamento atual',
    async run(ctx) {
      const u = getOrCreateUser(ctx.sender);
      if (!u.partner) return ctx.reply('❌ Você não está casado(a).');
      db.prepare('UPDATE users SET partner = NULL WHERE jid IN (?, ?)').run(ctx.sender, u.partner);
      await ctx.reply(\`💔 Divórcio concluído com @\${u.partner.split('@')[0]}.\`, [u.partner]);
    },
  },
  {
    name: 'rank',
    aliases: ['topxp', 'nivel'],
    category: 'PROFILE',
    description: 'Ranking dos 10 usuários com mais XP',
    async run(ctx) {
      const rows = db
        .prepare('SELECT jid, name, level, xp FROM users ORDER BY xp DESC LIMIT 10')
        .all() as { jid: string; name: string; level: number; xp: number }[];
      const text = rows.map((r, i) => \`\${i + 1}. *\${r.name || r.jid.split('@')[0]}* — Nv.\${r.level} (\${r.xp} XP)\`).join('\\n');
      await ctx.reply(\`⚡ *Top 10 XP*\\n\\n\${text}\`);
    },
  },
];
`;

  const toolsTs = `import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { config } from '../config.js';
import { db } from '../database.js';
import type { Command } from '../types.js';

export const toolsCommands: Command[] = [
  {
    name: 'qr',
    category: 'TOOLS',
    description: 'Gera uma imagem de QR Code offline',
    usage: '<texto ou link>',
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Informe o texto ou URL.');
      const png = await QRCode.toBuffer(ctx.text, { width: 512, margin: 2 });
      await ctx.sock.sendMessage(ctx.jid, { image: png, caption: '📱 QR Code gerado' }, { quoted: ctx.msg });
    },
  },
  {
    name: 'calc',
    aliases: ['calcular'],
    category: 'TOOLS',
    description: 'Calculadora matemática segura',
    usage: '2 + 2 * 10',
    async run(ctx) {
      const expr = ctx.text.replace(/\\^/g, '**');
      if (!expr || !/^[0-9+\\-*/().%\\s*]+$/.test(expr)) {
        return ctx.reply('❌ Expressão inválida. Use apenas números e operadores (+ - * / % ^).');
      }
      const res = Function(\`"use strict"; return (\${expr})\`)();
      await ctx.reply(\`🧮 \\\`\${ctx.text}\\\` = *\${res}*\`);
    },
  },
  {
    name: 'weather',
    aliases: ['clima'],
    category: 'TOOLS',
    description: 'Previsão do tempo de qualquer cidade',
    usage: '<cidade>',
    cooldown: 5,
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Informe a cidade. Ex: \`.clima São Paulo\`');
      const res = await fetch(\`https://wttr.in/\${encodeURIComponent(ctx.text)}?format=j1&lang=pt\`);
      const data = (await res.json()) as { current_condition?: Array<Record<string, string>> };
      const c = data.current_condition?.[0];
      if (!c) return ctx.reply('❌ Cidade não encontrada.');
      await ctx.reply(
        \`🌤️ *Clima em \${ctx.text}*\\n\` +
        \`🌡️ Temperatura: *\${c.temp_C}°C* (Sensação: \${c.FeelsLikeC}°C)\\n\` +
        \`💧 Umidade: *\${c.humidity}%*\\n\` +
        \`💨 Vento: *\${c.windspeedKmph} km/h*\`
      );
    },
  },
  {
    name: 'wiki',
    category: 'TOOLS',
    description: 'Busca resumo na Wikipédia em Português',
    usage: '<assunto>',
    cooldown: 4,
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Informe um termo.');
      const res = await fetch(\`https://pt.wikipedia.org/api/rest_v1/page/summary/\${encodeURIComponent(ctx.text)}\`);
      if (!res.ok) return ctx.reply('❌ Artigo não encontrado.');
      const data = (await res.json()) as { title?: string; extract?: string; content_urls?: { desktop?: { page?: string } } };
      await ctx.reply(\`📚 *\${data.title}*\\n\\n\${data.extract}\\n\\n🔗 \${data.content_urls?.desktop?.page || ''}\`);
    },
  },
  {
    name: 'tr',
    aliases: ['traduzir'],
    category: 'TOOLS',
    description: 'Traduz texto (ex: .tr en Olá mundo)',
    usage: '<idioma_destino> <texto>',
    cooldown: 4,
    async run(ctx) {
      const lang = ctx.args[0] || 'pt';
      const content = ctx.args.slice(1).join(' ');
      if (!content) return ctx.reply('❌ Use: \`.tr en Olá mundo\`');
      const res = await fetch(
        \`https://api.mymemory.translated.net/get?q=\${encodeURIComponent(content)}&langpair=autodetect|\${encodeURIComponent(lang)}\`
      );
      const data = (await res.json()) as { responseData?: { translatedText?: string } };
      await ctx.reply(\`🌐 *Tradução (\${lang}):*\\n\${data.responseData?.translatedText || 'Falha ao traduzir'}\`);
    },
  },
  {
    name: 'short',
    aliases: ['encurtar'],
    category: 'TOOLS',
    description: 'Encurta um link via is.gd',
    usage: 'https://...',
    async run(ctx) {
      if (!ctx.text.startsWith('http')) return ctx.reply('❌ Informe uma URL válida.');
      const res = await fetch(\`https://is.gd/create.php?format=simple&url=\${encodeURIComponent(ctx.text)}\`);
      await ctx.reply(\`🔗 Link encurtado: *\${await res.text()}*\`);
    },
  },
  {
    name: 'ai',
    aliases: ['ia', 'gpt'],
    category: 'TOOLS',
    description: 'Conversa com IA (Groq/OpenAI)',
    usage: '<pergunta>',
    cooldown: 5,
    async run(ctx) {
      if (!config.ai.key) return ctx.reply('⚠️ Configure \`AI_API_KEY\` no arquivo \`.env\`.');
      if (!ctx.text) return ctx.reply('❌ Faça uma pergunta.');
      await ctx.react('🧠');
      const res = await fetch(config.ai.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: \`Bearer \${config.ai.key}\` },
        body: JSON.stringify({
          model: config.ai.model,
          messages: [
            { role: 'system', content: \`Você é \${config.botName}, bot criado por \${config.ownerName}. Responda em português de forma direta.\` },
            { role: 'user', content: ctx.text },
          ],
        }),
      });
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      await ctx.reply(data.choices?.[0]?.message?.content || '❌ Não consegui responder agora.');
    },
  },
  {
    name: 'poll',
    aliases: ['enquete'],
    category: 'TOOLS',
    description: 'Cria uma enquete nativa no WhatsApp',
    usage: 'Pergunta | Opção 1 | Opção 2',
    async run(ctx) {
      const parts = ctx.text.split('|').map((s) => s.trim()).filter(Boolean);
      if (parts.length < 3) return ctx.reply('❌ Use: \`.poll Pergunta | Opção 1 | Opção 2\`');
      await ctx.sock.sendMessage(ctx.jid, {
        poll: { name: parts[0], values: parts.slice(1, 13), selectableCount: 1 },
      });
    },
  },
  {
    name: 'remind',
    aliases: ['lembrete'],
    category: 'TOOLS',
    description: 'Agenda um lembrete rápido',
    usage: '<tempo ex: 10m> <mensagem>',
    async run(ctx) {
      const m = ctx.args[0]?.match(/^(\\d+)(s|m|h)$/i);
      const note = ctx.args.slice(1).join(' ');
      if (!m || !note) return ctx.reply('❌ Use: \`.remind 10m Tomar água\`');
      const mult = m[2].toLowerCase() === 'h' ? 3_600_000 : m[2].toLowerCase() === 'm' ? 60_000 : 1000;
      const ms = parseInt(m[1]) * mult;
      if (ms > 24 * 3_600_000) return ctx.reply('❌ Máximo de 24h.');
      await ctx.reply(\`⏰ Lembrete definido para daqui a *\${ctx.args[0]}*!\`);
      setTimeout(() => {
        ctx.sock
          .sendMessage(ctx.jid, { text: \`⏰ *Lembrete* @\${ctx.senderNumber}: \${note}\`, mentions: [ctx.sender] })
          .catch(() => {});
      }, ms);
    },
  },
  {
    name: 'note',
    aliases: ['nota'],
    category: 'TOOLS',
    description: 'Salva ou lê uma nota rápida no chat',
    usage: '<nome> [conteúdo]',
    async run(ctx) {
      const key = ctx.args[0]?.toLowerCase();
      if (!key) return ctx.reply('❌ Use \`.note <nome> <texto>\` para salvar ou \`.note <nome>\` para ler.');
      const content = ctx.args.slice(1).join(' ');
      if (content) {
        db.prepare('INSERT OR REPLACE INTO notes (scope_jid, key, content) VALUES (?, ?, ?)').run(ctx.jid, key, content);
        return ctx.reply(\`📝 Nota *\${key}* salva!\`);
      }
      const row = db
        .prepare('SELECT content FROM notes WHERE scope_jid = ? AND key = ?')
        .get(ctx.jid, key) as { content: string } | undefined;
      if (!row) return ctx.reply('❌ Nota não encontrada.');
      await ctx.reply(\`📌 *\${key}:*\\n\${row.content}\`);
    },
  },
  {
    name: 'notes',
    aliases: ['notas'],
    category: 'TOOLS',
    description: 'Lista todas as notas salvas neste chat',
    async run(ctx) {
      const rows = db.prepare('SELECT key FROM notes WHERE scope_jid = ?').all(ctx.jid) as { key: string }[];
      if (!rows.length) return ctx.reply('📭 Nenhuma nota salva aqui.');
      await ctx.reply(\`📚 *Notas deste chat:*\\n\${rows.map((r) => \`• \\\`\${r.key}\\\`\`).join('\\n')}\`);
    },
  },
  {
    name: 'pass',
    aliases: ['senha'],
    category: 'TOOLS',
    description: 'Gera uma senha segura aleatória',
    usage: '[tamanho]',
    async run(ctx) {
      const len = Math.max(8, Math.min(64, parseInt(ctx.args[0] || '16')));
      const pwd = crypto.randomBytes(len).toString('base64url').slice(0, len);
      await ctx.reply(\`🔐 Senha gerada:\\n\\\`\${pwd}\\\`\`);
    },
  },
  {
    name: 'hash',
    aliases: ['b64'],
    category: 'TOOLS',
    description: 'Gera SHA-256 (.hash) ou Base64 (.b64)',
    usage: '<texto>',
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Informe o texto.');
      if (ctx.usedCommand.includes('b64')) {
        await ctx.reply(\`🧬 *Base64:*\\n\\\`\${Buffer.from(ctx.text).toString('base64')}\\\`\`);
      } else {
        const h = crypto.createHash('sha256').update(ctx.text).digest('hex');
        await ctx.reply(\`#️⃣ *SHA-256:*\\n\\\`\${h}\\\`\`);
      }
    },
  },
];
`;

  const funTs = `import type { Command } from '../types.js';

const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const ANIME_REACTIONS: Array<[string, string, string]> = [
  ['hug', 'hug', 'abraçou'], ['kiss', 'kiss', 'beijou'], ['pat', 'pat', 'fez cafuné em'],
  ['slap', 'slap', 'deu um tapa em'], ['poke', 'poke', 'cutucou'], ['wink', 'wink', 'piscou para'],
  ['dance', 'dance', 'está dançando com'], ['cry', 'cry', 'está chorando por'], ['smile', 'smile', 'sorriu para'],
  ['blush', 'blush', 'ficou sem graça com'], ['cuddle', 'cuddle', 'se aconchegou em'], ['bite', 'bite', 'mordeu'],
  ['bonk', 'bonk', 'deu um BONK em'], ['highfive', 'highfive', 'bateu aqui com'], ['wave', 'wave', 'acenou para'],
  ['happy', 'happy', 'está feliz com'], ['yeet', 'yeet', 'arremessou'], ['bully', 'bully', 'implicou com'],
  ['cringe', 'cringe', 'sentiu vergonha alheia de'], ['glomp', 'glomp', 'pulou abraçando'],
  ['handhold', 'handhold', 'segurou a mão de'], ['nom', 'nom', 'mordiscou'], ['smug', 'smug', 'olhou convencido para'],
  ['awoo', 'awoo', 'uivou para'], ['lick', 'lick', 'lambeu'], ['kickanime', 'kick', 'chutou'],
  ['kill', 'kill', 'eliminou'], ['waifu', 'waifu', 'invocou uma waifu'], ['neko', 'neko', 'invocou uma neko'],
  ['shinobu', 'shinobu', 'invocou a Shinobu'],
];

const animeCommands: Command[] = ANIME_REACTIONS.map(([name, endpoint, verb]) => ({
  name,
  category: 'ANIME',
  description: \`Reação anime: \${verb}\`,
  cooldown: 4,
  async run(ctx) {
    const res = await fetch(\`https://api.waifu.pics/sfw/\${endpoint}\`);
    const data = (await res.json()) as { url?: string };
    if (!data.url) return ctx.reply('❌ Falha ao buscar imagem.');
    const target = ctx.mentioned[0] || ctx.quotedSender;
    const caption = target
      ? \`✨ @\${ctx.senderNumber} \${verb} @\${target.split('@')[0]}!\`
      : \`✨ @\${ctx.senderNumber} \${verb}!\`;
    const mentions = target ? [ctx.sender, target] : [ctx.sender];
    await ctx.sock.sendMessage(ctx.jid, { image: { url: data.url }, caption, mentions }, { quoted: ctx.msg });
  },
}));

const gameCommands: Command[] = [
  {
    name: '8ball',
    aliases: ['bola8'],
    category: 'FUN',
    description: 'Responde uma pergunta de sim ou não',
    usage: '<pergunta>',
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Faça uma pergunta.');
      const ans = ['Sim, com certeza!', 'Provavelmente sim.', 'Talvez...', 'Não conte com isso.', 'Definitivamente não.', 'Pergunte de novo mais tarde.'];
      await ctx.reply(\`🎱 *Pergunta:* \${ctx.text}\\n*Resposta:* \${pick(ans)}\`);
    },
  },
  {
    name: 'roll',
    aliases: ['dado', 'd20'],
    category: 'FUN',
    description: 'Rola um dado (padrão d20)',
    usage: '[lados]',
    async run(ctx) {
      const sides = Math.max(2, Math.min(1000, parseInt(ctx.args[0] || '20')));
      await ctx.reply(\`🎲 Você rolou um *d\${sides}* e tirou: *\${Math.floor(Math.random() * sides) + 1}*\`);
    },
  },
  {
    name: 'choose',
    aliases: ['escolher'],
    category: 'FUN',
    description: 'Escolhe aleatoriamente entre opções separadas por |',
    usage: 'Pizza | Sushi | Hambúrguer',
    async run(ctx) {
      const opts = ctx.text.split('|').map((s) => s.trim()).filter(Boolean);
      if (opts.length < 2) return ctx.reply('❌ Separe as opções com \`|\`. Ex: \`.choose Pizza | Sushi\`');
      await ctx.reply(\`🎯 Eu escolho: *\${pick(opts)}*\`);
    },
  },
  {
    name: 'ship',
    aliases: ['compat'],
    category: 'FUN',
    description: 'Calcula compatibilidade entre duas pessoas',
    usage: '@pessoa1 @pessoa2',
    async run(ctx) {
      const a = ctx.mentioned[0] || ctx.sender;
      const b = ctx.mentioned[1] || ctx.quotedSender;
      if (!b) return ctx.reply('❌ Mencione 2 pessoas (ou 1 para testar com você).');
      const pct = Math.floor(Math.random() * 101);
      const bar = '❤️'.repeat(Math.round(pct / 20)) + '🖤'.repeat(5 - Math.round(pct / 20));
      await ctx.reply(\`💘 *Compatibilidade:* @\${a.split('@')[0]} + @\${b.split('@')[0]}\\n\${bar} *\${pct}%*\`, [a, b]);
    },
  },
  {
    name: 'chance',
    category: 'FUN',
    description: 'Mede a chance percentual de algo acontecer',
    usage: '<texto>',
    async run(ctx) {
      if (!ctx.text) return ctx.reply('❌ Ex: \`.chance de chover hoje\`');
      await ctx.reply(\`📊 A chance de *\${ctx.text}* é de *\${Math.floor(Math.random() * 101)}%*!\`);
    },
  },
  {
    name: 'ppt',
    aliases: ['jokenpo'],
    category: 'FUN',
    description: 'Pedra, Papel ou Tesoura contra o bot',
    usage: '<pedra | papel | tesoura>',
    async run(ctx) {
      const user = ctx.args[0]?.toLowerCase();
      const opts = ['pedra', 'papel', 'tesoura'];
      if (!opts.includes(user || '')) return ctx.reply('❌ Escolha: \`pedra\`, \`papel\` ou \`tesoura\`.');
      const bot = pick(opts);
      const win =
        (user === 'pedra' && bot === 'tesoura') ||
        (user === 'papel' && bot === 'pedra') ||
        (user === 'tesoura' && bot === 'papel');
      const result = user === bot ? '🤝 Empate!' : win ? '🏆 Você venceu!' : '🤖 Eu venci!';
      await ctx.reply(\`Você: *\${user}* vs Bot: *\${bot}*\\n\${result}\`);
    },
  },
  {
    name: 'verdade',
    category: 'FUN',
    description: 'Pergunta aleatória de Verdade ou Desafio',
    async run(ctx) {
      const q = [
        'Qual foi o maior mico que você já pagou em público?',
        'Qual segredo você nunca contou pra ninguém deste grupo?',
        'Quem foi a última pessoa que você stalkeou?',
        'Qual a maior mentira que você já contou?',
      ];
      await ctx.reply(\`🤫 *Verdade:* \${pick(q)}\`);
    },
  },
  {
    name: 'desafio',
    category: 'FUN',
    description: 'Desafio aleatório de Verdade ou Desafio',
    async run(ctx) {
      const d = [
        'Mande um áudio cantando o refrão da música que está na sua cabeça.',
        'Envie o 5º sticker mais recente dos seus favoritos.',
        'Mude seu recado do WhatsApp para "Fã nº 1 do bot do ${cfg.ownerName}" por 10 minutos.',
        'Elogie a última pessoa que mandou mensagem antes de você.',
      ];
      await ctx.reply(\`🔥 *Desafio:* \${pick(d)}\`);
    },
  },
];

export const funCommands: Command[] = [...gameCommands, ...animeCommands];
`;

  return [
    { path: 'src/commands/stickers.ts', language: 'typescript', summary: '12 comandos completos de geração e edição de figurinhas', content: stickersTs },
    { path: 'src/commands/main.ts', language: 'typescript', summary: `8 comandos principais (.menu, .owner → ${cfg.ownerName}, .ping, .status)`, content: mainTs },
    { path: 'src/commands/admin.ts', language: 'typescript', summary: '18 comandos de moderação e administração de grupos', content: adminTs },
    { path: 'src/commands/economy.ts', language: 'typescript', summary: '18 comandos de economia, loja, banco e apostas', content: economyTs },
    { path: 'src/commands/profile.ts', language: 'typescript', summary: '7 comandos de perfil, XP, ranking e casamento', content: profileTs },
    { path: 'src/commands/tools.ts', language: 'typescript', summary: '13 comandos utilitários (QR, clima, wiki, IA, enquete, notas)', content: toolsTs },
    { path: 'src/commands/fun.ts', language: 'typescript', summary: '8 mini-jogos + 30 comandos de reações anime (38 total)', content: funTs },
  ];
}
