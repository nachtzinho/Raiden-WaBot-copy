import JSZip from 'jszip';
import type { BotConfig, RepoFile } from './botTypes';
import { buildCoreRepoFiles } from './repoCoreFiles';
import { buildCommandRepoFiles } from './repoCommandFiles';

export function generateRepositoryFiles(cfg: BotConfig): RepoFile[] {
  return [...buildCoreRepoFiles(cfg), ...buildCommandRepoFiles(cfg)];
}

export async function exportRepositoryZip(cfg: BotConfig): Promise<void> {
  const files = generateRepositoryFiles(cfg);
  const zip = new JSZip();
  const rootName = cfg.repoName.toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'raiden-turbo';
  const rootFolder = zip.folder(rootName);

  if (!rootFolder) return;

  for (const file of files) {
    rootFolder.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${rootName}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildGitPushScript(cfg: BotConfig): string {
  const repoSlug = cfg.repoName.toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'raiden-turbo';
  const userSlug = cfg.githubUsername.trim().replace(/\s+/g, '-') || 'nacht';

  return `unzip ${repoSlug}.zip && cd ${repoSlug}
cp .env.example .env
git init
git add .
git commit -m "feat: ${cfg.botName} com modulo de figurinhas por ${cfg.ownerName}"
git branch -M main
git remote add origin https://github.com/${userSlug}/${repoSlug}.git
git push -u origin main`;
}
