export type CommandCategory =
  | 'STICKERS'
  | 'MAIN'
  | 'ADMIN'
  | 'ECONOMY'
  | 'PROFILE'
  | 'TOOLS'
  | 'FUN'
  | 'ANIME';

export interface BotConfig {
  botName: string;
  ownerName: string;
  ownerNumber: string;
  prefix: string;
  stickerPack: string;
  stickerAuthor: string;
  pairingMode: 'qr' | 'code';
  repoName: string;
  githubUsername: string;
  aiModel: string;
}

export interface RepoFile {
  path: string;
  language: 'typescript' | 'json' | 'markdown' | 'env' | 'text';
  summary: string;
  content: string;
}

export interface CommandMeta {
  name: string;
  aliases?: string[];
  category: CommandCategory;
  description: string;
  usage?: string;
  cooldown: number;
  permissions: string;
}

export const DEFAULT_BOT_CONFIG: BotConfig = {
  botName: 'Raiden Turbo',
  ownerName: 'nacht',
  ownerNumber: '5511999999999',
  prefix: '.',
  stickerPack: 'Raiden Turbo',
  stickerAuthor: 'nacht',
  pairingMode: 'qr',
  repoName: 'raiden-turbo',
  githubUsername: 'nacht',
  aiModel: 'llama-3.3-70b-versatile',
};
