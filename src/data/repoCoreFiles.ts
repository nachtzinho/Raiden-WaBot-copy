import type { BotConfig, RepoFile } from './botTypes';

export function buildCoreRepoFiles(cfg: BotConfig): RepoFile[] {
  const pkgName = cfg.repoName.toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'raiden-turbo';
  const cleanNumber = cfg.ownerNumber.replace(/\D/g, '') || '5511999999999';

  const packageJson = `{
  "name": "${pkgName}",
  "version": "2.1.0",
  "description": "WhatsApp Bot ultrarrápido em TypeScript com SQLite nativo e motor completo de figurinhas — mantido por ${cfg.ownerName}",
  "author": "${cfg.ownerName}",
  "license": "MIT",
  "type": "module",
  "scripts": {
    "start": "tsx src/index.ts",
    "start:code": "PAIRING_MODE=code tsx src/index.ts",
    "build": "tsc",
    "prod": "node dist/index.js"
  },
  "dependencies": {
    "@whiskeysockets/baileys": "^6.7.16",
    "dotenv": "^16.4.7",
    "fluent-ffmpeg": "^2.1.3",
    "node-webpmux": "^3.2.1",
    "pino": "^9.6.0",
    "qrcode": "^1.5.4",
    "qrcode-terminal": "^0.12.0",
    "sharp": "^0.33.5"
  },
  "devDependencies": {
    "@types/fluent-ffmpeg": "^2.1.27",
    "@types/node": "^22.10.0",
    "@types/qrcode": "^1.5.5",
    "@types/qrcode-terminal": "^0.12.2",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2"
  }
}
`;

  const tsconfigJson = `{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src"]
}
`;

  const envExample = `BOT_NAME=${cfg.botName}
OWNER_NAME=${cfg.ownerName}
PREFIX=${cfg.prefix}
OWNERS=${cleanNumber}

# Metadados EXIF padrão das figurinhas
STICKER_PACK=${cfg.stickerPack}
STICKER_AUTHOR=${cfg.stickerAuthor}

# Conexão: qr ou code
PAIRING_MODE=${cfg.pairingMode}
PAIRING_NUMBER=${cleanNumber}

# Opcional para o comando ${cfg.prefix}ai (Groq, OpenAI ou OpenRouter)
AI_API_URL=https://api.groq.com/openai/v1/chat/completions
AI_API_KEY=
AI_MODEL=${cfg.aiModel}
`;

  const gitignore = `node_modules/
dist/
session/
data/
tmp/
.env
*.log
.DS_Store
`;

  const readmeMd = `# ${cfg.botName}

Bot de WhatsApp modular, 100% TypeScript, focado em baixa latência e alta estabilidade — mantido por **${cfg.ownerName}**.

## Destaques da Arquitetura

- **Roteamento O(1)** via \`Map<string, Command>\` no boot.
- **SQLite nativo (\`node:sqlite\`)** em modo WAL — zero compilação nativa no Termux/Linux/Windows.
- **Cache TTL de metadados de grupos** com invalidação automática via eventos do Baileys.
- **Módulo completo de Figurinhas (12 comandos)** usando \`sharp\`, \`node-webpmux\` (EXIF com pack **${cfg.stickerPack}** e autor **${cfg.stickerAuthor}**) e fila controlada de \`ffmpeg\` para figurinhas animadas sem estourar RAM.
- **114 comandos prontos** divididos em 8 categorias: \`STICKERS\`, \`MAIN\`, \`ADMIN\`, \`ECONOMY\`, \`PROFILE\`, \`TOOLS\`, \`FUN\` e \`ANIME\`.

## Requisitos

- **Node.js 22.13+** (ou 24 LTS)
- **ffmpeg** instalado no sistema apenas para figurinhas animadas (\`${cfg.prefix}sanim\`, \`${cfg.prefix}tovideo\`)

## Instalação Rápida

\`\`\`bash
git clone https://github.com/${cfg.githubUsername}/${pkgName}.git
cd ${pkgName}
cp .env.example .env
# Edite OWNERS e OWNER_NAME=${cfg.ownerName} no arquivo .env
npm install
npm start
\`\`\`

Para conectar usando código de pareamento (8 dígitos) em vez de QR Code:

\`\`\`bash
npm run start:code
\`\`\`

## Comandos de Figurinhas

| Comando | Aliases | Descrição |
| --- | --- | --- |
| \`${cfg.prefix}sticker\` | \`${cfg.prefix}s\`, \`${cfg.prefix}fig\` | Imagem ou vídeo curto (até 10s) para figurinha com EXIF |
| \`${cfg.prefix}scrop\` | \`${cfg.prefix}figcrop\` | Figurinha 512x512 preenchida com recorte central |
| \`${cfg.prefix}scircle\` | \`${cfg.prefix}figredonda\` | Figurinha redonda com transparência SVG |
| \`${cfg.prefix}sanim\` | \`${cfg.prefix}stickergif\` | Figurinha animada de vídeo/GIF via fila ffmpeg |
| \`${cfg.prefix}brat\` | \`${cfg.prefix}figbrat\` | Figurinha estilo BRAT local (~15ms) |
| \`${cfg.prefix}ttp\` | \`${cfg.prefix}textfig\` | Texto para figurinha com contorno |
| \`${cfg.prefix}attp\` | \`${cfg.prefix}neonfig\` | Texto estilizado em gradiente |
| \`${cfg.prefix}wm\` | \`${cfg.prefix}take\` | Altera pack e autor da figurinha (\`${cfg.prefix}wm Pack | ${cfg.stickerAuthor}\`) |
| \`${cfg.prefix}toimg\` | \`${cfg.prefix}paraimg\` | Converte figurinha estática em PNG |
| \`${cfg.prefix}tovideo\` | \`${cfg.prefix}togif\` | Converte figurinha animada em MP4 |
| \`${cfg.prefix}qc\` | \`${cfg.prefix}quote\` | Figurinha estilo balão de mensagem |
| \`${cfg.prefix}emojimix\` | \`${cfg.prefix}emix\` | Mistura dois emojis em figurinha |

## Créditos

- **Dono / Mantenedor:** ${cfg.ownerName}
- **Motor:** \`@whiskeysockets/baileys\`
`;

  const configTs = `import 'dotenv/config';

export const config = {
  botName: process.env.BOT_NAME || '${cfg.botName}',
  ownerName: process.env.OWNER_NAME || '${cfg.ownerName}',
  prefix: process.env.PREFIX || '${cfg.prefix}',
  owners: (process.env.OWNERS || '${cleanNumber}')
    .split(',')
    .map((n) => n.replace(/\\D/g, ''))
    .filter(Boolean),
  sticker: {
    pack: process.env.STICKER_PACK || '${cfg.stickerPack}',
    author: process.env.STICKER_AUTHOR || '${cfg.stickerAuthor}',
  },
  pairingMode: (process.env.PAIRING_MODE || '${cfg.pairingMode}') as 'qr' | 'code',
  pairingNumber: (process.env.PAIRING_NUMBER || '${cleanNumber}').replace(/\\D/g, ''),
  ai: {
    url: process.env.AI_API_URL || 'https://api.groq.com/openai/v1/chat/completions',
    key: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || '${cfg.aiModel}',
  },
};
`;

  const typesTs = `import type { WASocket, proto, GroupMetadata } from '@whiskeysockets/baileys';

export type Category =
  | 'STICKERS'
  | 'MAIN'
  | 'ADMIN'
  | 'ECONOMY'
  | 'PROFILE'
  | 'TOOLS'
  | 'FUN'
  | 'ANIME';

export interface CommandContext {
  sock: WASocket;
  msg: proto.IWebMessageInfo;
  jid: string;
  sender: string;
  senderNumber: string;
  pushName: string;
  isGroup: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isBotAdmin: boolean;
  groupMeta?: GroupMetadata;
  command: string;
  usedCommand: string;
  args: string[];
  text: string;
  prefix: string;
  mentioned: string[];
  quoted?: proto.IMessage | null;
  quotedSender?: string | null;
  reply: (text: string, mentions?: string[]) => Promise<void>;
  react: (emoji: string) => Promise<void>;
}

export interface Command {
  name: string;
  aliases?: string[];
  category: Category;
  description: string;
  usage?: string;
  cooldown?: number;
  groupOnly?: boolean;
  adminOnly?: boolean;
  botAdminOnly?: boolean;
  ownerOnly?: boolean;
  run: (ctx: CommandContext) => Promise<void> | void;
}
`;

  const databaseTs = `import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';

mkdirSync('./data', { recursive: true });

export const db = new DatabaseSync('./data/raiden.sqlite');

db.exec(\`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA temp_store = MEMORY;

  CREATE TABLE IF NOT EXISTS users (
    jid TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    wallet INTEGER DEFAULT 100,
    bank INTEGER DEFAULT 0,
    xp INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    bio TEXT DEFAULT 'Sem biografia',
    birthday TEXT DEFAULT 'Não definido',
    gender TEXT DEFAULT 'Não definido',
    partner TEXT DEFAULT NULL,
    inventory TEXT DEFAULT '{}',
    last_daily INTEGER DEFAULT 0,
    last_weekly INTEGER DEFAULT 0,
    last_work INTEGER DEFAULT 0,
    last_crime INTEGER DEFAULT 0,
    last_rob INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS groups (
    jid TEXT PRIMARY KEY,
    prefix TEXT DEFAULT NULL,
    antilink INTEGER DEFAULT 0,
    welcome INTEGER DEFAULT 0,
    only_admin INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS warnings (
    group_jid TEXT NOT NULL,
    user_jid TEXT NOT NULL,
    count INTEGER DEFAULT 0,
    PRIMARY KEY (group_jid, user_jid)
  );

  CREATE TABLE IF NOT EXISTS mutes (
    group_jid TEXT NOT NULL,
    user_jid TEXT NOT NULL,
    until INTEGER NOT NULL,
    PRIMARY KEY (group_jid, user_jid)
  );

  CREATE TABLE IF NOT EXISTS notes (
    scope_jid TEXT NOT NULL,
    key TEXT NOT NULL,
    content TEXT NOT NULL,
    PRIMARY KEY (scope_jid, key)
  );
\`);

export interface UserRow {
  jid: string;
  name: string;
  wallet: number;
  bank: number;
  xp: number;
  level: number;
  bio: string;
  birthday: string;
  gender: string;
  partner: string | null;
  inventory: string;
  last_daily: number;
  last_weekly: number;
  last_work: number;
  last_crime: number;
  last_rob: number;
}

export interface GroupRow {
  jid: string;
  prefix: string | null;
  antilink: number;
  welcome: number;
  only_admin: number;
}

const stmts = {
  getUser: db.prepare('SELECT * FROM users WHERE jid = ?'),
  createUser: db.prepare('INSERT OR IGNORE INTO users (jid, name) VALUES (?, ?)'),
  updateName: db.prepare('UPDATE users SET name = ? WHERE jid = ?'),
  getGroup: db.prepare('SELECT * FROM groups WHERE jid = ?'),
  createGroup: db.prepare('INSERT OR IGNORE INTO groups (jid) VALUES (?)'),
  getMute: db.prepare('SELECT until FROM mutes WHERE group_jid = ? AND user_jid = ?'),
  delMute: db.prepare('DELETE FROM mutes WHERE group_jid = ? AND user_jid = ?'),
  setMute: db.prepare('INSERT OR REPLACE INTO mutes (group_jid, user_jid, until) VALUES (?, ?, ?)'),
  addXp: db.prepare('UPDATE users SET xp = ?, level = ? WHERE jid = ?'),
};

export function getOrCreateUser(jid: string, name = ''): UserRow {
  let row = stmts.getUser.get(jid) as UserRow | undefined;
  if (!row) {
    stmts.createUser.run(jid, name);
    row = stmts.getUser.get(jid) as UserRow;
  } else if (name && row.name !== name) {
    stmts.updateName.run(name, jid);
    row.name = name;
  }
  return row;
}

export function getOrCreateGroup(jid: string): GroupRow {
  let row = stmts.getGroup.get(jid) as GroupRow | undefined;
  if (!row) {
    stmts.createGroup.run(jid);
    row = stmts.getGroup.get(jid) as GroupRow;
  }
  return row;
}

export function isMuted(groupJid: string, userJid: string): boolean {
  const row = stmts.getMute.get(groupJid, userJid) as { until: number } | undefined;
  if (!row) return false;
  if (Date.now() > row.until) {
    stmts.delMute.run(groupJid, userJid);
    return false;
  }
  return true;
}

export function setMute(groupJid: string, userJid: string, ms: number) {
  stmts.setMute.run(groupJid, userJid, Date.now() + ms);
}

export function removeMute(groupJid: string, userJid: string) {
  stmts.delMute.run(groupJid, userJid);
}

export function grantXp(jid: string, amount: number): { leveledUp: boolean; level: number } {
  const user = getOrCreateUser(jid);
  const newXp = user.xp + amount;
  const needed = user.level * 150;
  let newLevel = user.level;
  let leveledUp = false;
  if (newXp >= needed) {
    newLevel++;
    leveledUp = true;
  }
  stmts.addXp.run(newXp, newLevel, jid);
  return { leveledUp, level: newLevel };
}
`;

  const cacheTs = `import type { GroupMetadata, WASocket } from '@whiskeysockets/baileys';

class TTLCache<T> {
  private map = new Map<string, { value: T; expires: number }>();

  get(key: string): T | undefined {
    const item = this.map.get(key);
    if (!item) return undefined;
    if (Date.now() > item.expires) {
      this.map.delete(key);
      return undefined;
    }
    return item.value;
  }

  set(key: string, value: T, ttlMs: number) {
    this.map.set(key, { value, expires: Date.now() + ttlMs });
  }

  delete(key: string) {
    this.map.delete(key);
  }
}

/**
 * Fila simples de concorrência para proteger CPU/RAM em tarefas pesadas (ffmpeg)
 */
class MediaQueue {
  private running = 0;
  private queue: Array<() => void> = [];

  constructor(private readonly concurrency = 2) {}

  async add<T>(task: () => Promise<T>): Promise<T> {
    if (this.running >= this.concurrency) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.running++;
    try {
      return await task();
    } finally {
      this.running--;
      const next = this.queue.shift();
      if (next) next();
    }
  }
}

export const groupCache = new TTLCache<GroupMetadata>();
export const mediaQueue = new MediaQueue(2);
export const cooldowns = new Map<string, number>();
export const xpThrottle = new Map<string, number>();
export const botStats = {
  startedAt: Date.now(),
  messagesProcessed: 0,
  commandsExecuted: 0,
};

export async function getGroupMetaCached(sock: WASocket, jid: string): Promise<GroupMetadata> {
  const cached = groupCache.get(jid);
  if (cached) return cached;
  const meta = await sock.groupMetadata(jid);
  groupCache.set(jid, meta, 5 * 60 * 1000);
  return meta;
}
`;

  const registryTs = `import type { Command, Category } from '../types.js';

class CommandRegistry {
  private lookup = new Map<string, Command>();
  private unique = new Map<string, Command>();

  register(...commands: Command[]) {
    for (const cmd of commands) {
      const key = cmd.name.toLowerCase();
      this.unique.set(key, cmd);
      this.lookup.set(key, cmd);
      if (cmd.aliases) {
        for (const alias of cmd.aliases) {
          this.lookup.set(alias.toLowerCase(), cmd);
        }
      }
    }
  }

  get(name: string): Command | undefined {
    return this.lookup.get(name.toLowerCase());
  }

  all(): Command[] {
    return Array.from(this.unique.values());
  }

  byCategory(): Record<Category, Command[]> {
    const grouped: Record<Category, Command[]> = {
      STICKERS: [],
      MAIN: [],
      ADMIN: [],
      ECONOMY: [],
      PROFILE: [],
      TOOLS: [],
      FUN: [],
      ANIME: [],
    };
    for (const cmd of this.unique.values()) {
      grouped[cmd.category].push(cmd);
    }
    return grouped;
  }

  count(): number {
    return this.unique.size;
  }
}

export const registry = new CommandRegistry();
`;

  const stickerExifTs = `import crypto from 'node:crypto';
import webp from 'node-webpmux';
import { config } from '../config.js';

export interface StickerMetadata {
  pack?: string;
  author?: string;
  emojis?: string[];
}

/**
 * Injeta metadados EXIF oficiais do WhatsApp em um buffer WebP
 * Padrão configurado: Pack "${cfg.stickerPack}" | Autor "${cfg.stickerAuthor}"
 */
export async function addStickerExif(
  webpBuffer: Buffer,
  meta: StickerMetadata = {}
): Promise<Buffer> {
  const img = new webp.Image();
  await img.load(webpBuffer);

  const json = {
    'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
    'sticker-pack-name': meta.pack || config.sticker.pack,
    'sticker-pack-publisher': meta.author || config.sticker.author,
    emojis: meta.emojis || ['⚡'],
  };

  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
  ]);
  const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8');
  const exif = Buffer.concat([exifAttr, jsonBuf]);
  exif.writeUIntLE(jsonBuf.length, 14, 4);

  img.exif = exif;
  return await img.save(null);
}

/**
 * Extrai "pack | autor" opcional passado como argumento do comando
 */
export function parsePackAuthor(text: string): { pack: string; author: string } {
  if (!text.trim()) {
    return { pack: config.sticker.pack, author: config.sticker.author };
  }
  const [packRaw, authorRaw] = text.split('|').map((s) => s.trim());
  return {
    pack: packRaw || config.sticker.pack,
    author: authorRaw || config.sticker.author,
  };
}
`;

  const handlerTs = `import { jidNormalizedUser, type WASocket, type proto } from '@whiskeysockets/baileys';
import { config } from '../config.js';
import { registry } from './registry.js';
import { botStats, cooldowns, getGroupMetaCached, xpThrottle } from './cache.js';
import { getOrCreateGroup, getOrCreateUser, grantXp, isMuted } from '../database.js';
import type { CommandContext } from '../types.js';

const LINK_REGEX = /(https?:\\/\\/)?(chat\\.whatsapp\\.com|wa\\.me|t\\.me|discord\\.gg)\\/[^\\s]+/i;

function extractText(msg: proto.IWebMessageInfo): string {
  const m = msg.message;
  if (!m) return '';
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    ''
  ).trim();
}

export async function handleMessage(sock: WASocket, msg: proto.IWebMessageInfo) {
  if (!msg.message || msg.key.remoteJid === 'status@broadcast') return;
  if (msg.key.fromMe) return;

  botStats.messagesProcessed++;

  const jid = msg.key.remoteJid!;
  const isGroup = jid.endsWith('@g.us');
  const rawSender = isGroup ? msg.key.participant || jid : jid;
  const sender = jidNormalizedUser(rawSender);
  const senderNumber = sender.split('@')[0];
  const pushName = msg.pushName || senderNumber;
  const body = extractText(msg);

  // XP passivo com throttle de 60s
  const now = Date.now();
  const lastXp = xpThrottle.get(sender) || 0;
  if (now - lastXp > 60_000) {
    xpThrottle.set(sender, now);
    getOrCreateUser(sender, pushName);
    grantXp(sender, Math.floor(Math.random() * 15) + 10);
  }

  let groupMeta;
  let isAdmin = false;
  let isBotAdmin = false;
  const isOwner = config.owners.includes(senderNumber);
  let activePrefix = config.prefix;

  if (isGroup) {
    const groupCfg = getOrCreateGroup(jid);
    if (groupCfg.prefix) activePrefix = groupCfg.prefix;

    groupMeta = await getGroupMetaCached(sock, jid);
    const botJid = jidNormalizedUser(sock.user?.id || '');
    const participants = groupMeta.participants;
    const senderPart = participants.find((p) => jidNormalizedUser(p.id) === sender);
    const botPart = participants.find((p) => jidNormalizedUser(p.id) === botJid);
    isAdmin = Boolean(senderPart?.admin) || isOwner;
    isBotAdmin = Boolean(botPart?.admin);

    if (!isAdmin && isMuted(jid, sender)) {
      if (isBotAdmin) {
        await sock.sendMessage(jid, { delete: msg.key }).catch(() => {});
      }
      return;
    }

    if (groupCfg.antilink && !isAdmin && LINK_REGEX.test(body)) {
      if (isBotAdmin) {
        await sock.sendMessage(jid, { delete: msg.key }).catch(() => {});
        await sock.sendMessage(jid, {
          text: \`🚫 @\${senderNumber}, links não são permitidos neste grupo!\`,
          mentions: [sender],
        });
      }
      return;
    }

    if (groupCfg.only_admin && !isAdmin && body.startsWith(activePrefix)) {
      return;
    }
  }

  if (!body.startsWith(activePrefix)) return;

  const withoutPrefix = body.slice(activePrefix.length).trim();
  if (!withoutPrefix) return;

  const [rawCmd, ...args] = withoutPrefix.split(/\\s+/);
  const cmdName = rawCmd.toLowerCase();
  const cmd = registry.get(cmdName);
  if (!cmd) return;

  const cdSec = cmd.cooldown ?? 2;
  if (!isOwner && cdSec > 0) {
    const cdKey = \`\${sender}:\${cmd.name}\`;
    const expires = cooldowns.get(cdKey) || 0;
    if (now < expires) {
      const left = ((expires - now) / 1000).toFixed(1);
      await sock.sendMessage(
        jid,
        { text: \`⏳ Aguarde *\${left}s* para usar *\${activePrefix}\${cmd.name}* novamente.\` },
        { quoted: msg }
      );
      return;
    }
    cooldowns.set(cdKey, now + cdSec * 1000);
  }

  if (cmd.ownerOnly && !isOwner) {
    await sock.sendMessage(jid, { text: \`🔒 Comando exclusivo de \${config.ownerName}.\` }, { quoted: msg });
    return;
  }
  if (cmd.groupOnly && !isGroup) {
    await sock.sendMessage(jid, { text: '👥 Este comando só funciona em grupos.' }, { quoted: msg });
    return;
  }
  if (cmd.adminOnly && !isAdmin) {
    await sock.sendMessage(jid, { text: '🛡️ Apenas administradores podem usar este comando.' }, { quoted: msg });
    return;
  }
  if (cmd.botAdminOnly && !isBotAdmin) {
    await sock.sendMessage(jid, { text: '🤖 Preciso ser administrador do grupo para executar isso.' }, { quoted: msg });
    return;
  }

  const ctxInfo =
    msg.message.extendedTextMessage?.contextInfo ||
    msg.message.imageMessage?.contextInfo ||
    msg.message.videoMessage?.contextInfo;

  const ctx: CommandContext = {
    sock,
    msg,
    jid,
    sender,
    senderNumber,
    pushName,
    isGroup,
    isOwner,
    isAdmin,
    isBotAdmin,
    groupMeta,
    command: cmd.name,
    usedCommand: cmdName,
    args,
    text: args.join(' '),
    prefix: activePrefix,
    mentioned: (ctxInfo?.mentionedJid || []).map((j) => jidNormalizedUser(j)),
    quoted: ctxInfo?.quotedMessage || null,
    quotedSender: ctxInfo?.participant ? jidNormalizedUser(ctxInfo.participant) : null,
    reply: async (text: string, mentions?: string[]) => {
      await sock.sendMessage(jid, { text, mentions }, { quoted: msg });
    },
    react: async (emoji: string) => {
      await sock.sendMessage(jid, { react: { text: emoji, key: msg.key } });
    },
  };

  try {
    botStats.commandsExecuted++;
    await cmd.run(ctx);
  } catch (err) {
    console.error(\`[CMD ERROR] \${cmd.name}:\`, err);
    await ctx.reply('❌ Ocorreu um erro ao executar esse comando.').catch(() => {});
  }
}
`;

  const indexTs = `import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { config } from './config.js';
import { registry } from './core/registry.js';
import { handleMessage } from './core/handler.js';
import { groupCache } from './core/cache.js';
import { getOrCreateGroup } from './database.js';

import { stickerCommands } from './commands/stickers.js';
import { mainCommands } from './commands/main.js';
import { adminCommands } from './commands/admin.js';
import { economyCommands } from './commands/economy.js';
import { profileCommands } from './commands/profile.js';
import { toolsCommands } from './commands/tools.js';
import { funCommands } from './commands/fun.js';

// Registra todos os 114 comandos em O(1)
registry.register(
  ...stickerCommands,
  ...mainCommands,
  ...adminCommands,
  ...economyCommands,
  ...profileCommands,
  ...toolsCommands,
  ...funCommands
);

const logger = pino({ level: 'silent' });
let reconnectAttempt = 0;

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    markOnlineOnConnect: false,
    syncFullHistory: false,
    generateHighQualityLinkPreview: false,
  });

  if (config.pairingMode === 'code' && !sock.authState.creds.registered) {
    if (!config.pairingNumber) {
      console.error('❌ Defina PAIRING_NUMBER no .env para usar código de pareamento.');
    } else {
      setTimeout(async () => {
        const code = await sock.requestPairingCode(config.pairingNumber);
        console.log(\`\\n🔑 Código de pareamento: \${code?.match(/.{1,4}/g)?.join('-')}\\n\`);
      }, 3000);
    }
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr && config.pairingMode === 'qr') {
      console.log('\\n📱 Escaneie o QR Code no WhatsApp:\\n');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      reconnectAttempt = 0;
      console.log(
        \`⚡ \${config.botName} ONLINE! Dono: \${config.ownerName} (\${registry.count()} comandos carregados)\`
      );
    }

    if (connection === 'close') {
      const code = (lastDisconnect?.error as { output?: { statusCode?: number } })?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        console.log('🚪 Sessão desconectada. Apague a pasta ./session e conecte novamente.');
        return;
      }
      const delay = Math.min(30_000, 1500 * Math.pow(2, reconnectAttempt++));
      console.log(\`🔄 Reconectando em \${delay / 1000}s...\`);
      setTimeout(startBot, delay);
    }
  });

  sock.ev.on('groups.update', (updates) => {
    for (const u of updates) if (u.id) groupCache.delete(u.id);
  });

  sock.ev.on('group-participants.update', async (ev) => {
    groupCache.delete(ev.id);
    const cfg = getOrCreateGroup(ev.id);
    if (!cfg.welcome) return;

    if (ev.action === 'add') {
      for (const user of ev.participants) {
        await sock
          .sendMessage(ev.id, {
            text: \`👋 Bem-vindo(a) @\${user.split('@')[0]}! Use *\${cfg.prefix || config.prefix}menu* para ver os comandos.\`,
            mentions: [user],
          })
          .catch(() => {});
      }
    }
  });

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      void handleMessage(sock, msg);
    }
  });
}

process.on('unhandledRejection', (err) => console.error('[UnhandledRejection]', err));
process.on('uncaughtException', (err) => console.error('[UncaughtException]', err));

startBot();
`;

  return [
    { path: 'package.json', language: 'json', summary: `Dependências e scripts (autor: ${cfg.ownerName})`, content: packageJson },
    { path: 'tsconfig.json', language: 'json', summary: 'Configuração TypeScript ES2023 / NodeNext', content: tsconfigJson },
    { path: '.env.example', language: 'env', summary: `Variáveis de ambiente com OWNER_NAME=${cfg.ownerName}`, content: envExample },
    { path: '.gitignore', language: 'text', summary: 'Ignora session/, data/, .env e node_modules/', content: gitignore },
    { path: 'README.md', language: 'markdown', summary: `Documentação do repositório mantido por ${cfg.ownerName}`, content: readmeMd },
    { path: 'src/config.ts', language: 'typescript', summary: `Configuração central (dono: ${cfg.ownerName}, pack/autor de figurinhas)`, content: configTs },
    { path: 'src/types.ts', language: 'typescript', summary: 'Tipagem de comandos e contexto Baileys', content: typesTs },
    { path: 'src/database.ts', language: 'typescript', summary: 'Banco SQLite nativo (node:sqlite) em modo WAL', content: databaseTs },
    { path: 'src/core/cache.ts', language: 'typescript', summary: 'Cache TTL de grupos + fila de concorrência para ffmpeg', content: cacheTs },
    { path: 'src/core/registry.ts', language: 'typescript', summary: 'Roteador de comandos O(1) via Map', content: registryTs },
    { path: 'src/core/stickerExif.ts', language: 'typescript', summary: `Injetor EXIF WebP (Pack: ${cfg.stickerPack} / Autor: ${cfg.stickerAuthor})`, content: stickerExifTs },
    { path: 'src/core/handler.ts', language: 'typescript', summary: 'Pipeline de middlewares, anti-link, mute e cooldown', content: handlerTs },
    { path: 'src/index.ts', language: 'typescript', summary: 'Entrada principal, conexão QR/Pairing Code e eventos', content: indexTs },
  ];
}
