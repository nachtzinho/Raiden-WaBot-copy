import { useState } from 'react';
import { Check, Copy, Download, RotateCcw, Terminal } from 'lucide-react';
import type { BotConfig, RepoFile } from '../data/botTypes';
import { buildGitPushScript } from '../data/repoGenerator';

interface OverviewPanelProps {
  config: BotConfig;
  files: RepoFile[];
  totalCommands: number;
  stickerCommandsCount: number;
  onChangeConfig: (next: BotConfig) => void;
  onResetConfig: () => void;
  onDownloadZip: () => void;
  onNavigate: (tab: 'files' | 'stickers' | 'commands' | 'simulator') => void;
}

export function OverviewPanel({
  config,
  files,
  totalCommands,
  stickerCommandsCount,
  onChangeConfig,
  onResetConfig,
  onDownloadZip,
  onNavigate,
}: OverviewPanelProps) {
  const [copiedBlock, setCopiedBlock] = useState<'git' | 'run' | null>(null);

  const gitScript = buildGitPushScript(config);
  const runScript = `npm install\n${config.pairingMode === 'code' ? 'npm run start:code' : 'npm start'}`;

  const copyText = async (text: string, id: 'git' | 'run') => {
    await navigator.clipboard.writeText(text);
    setCopiedBlock(id);
    setTimeout(() => setCopiedBlock(null), 1800);
  };

  const updateField = <K extends keyof BotConfig>(key: K, value: BotConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  return (
    <div className="space-y-8">
      {/* Resumo de métricas reais do projeto */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Dono configurado</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 truncate">
            {config.ownerName || 'nacht'}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums truncate">
            {config.ownerNumber || '5511999999999'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('commands')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Total de comandos</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {totalCommands}
          </p>
          <p className="mt-1 text-xs text-slate-500">8 categorias · roteador O(1)</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('stickers')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Módulo de figurinhas</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stickerCommandsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">EXIF · sharp · fila ffmpeg</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('files')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500">Arquivos no repositório</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {files.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">TypeScript + SQLite nativo</p>
        </button>
      </section>

      {/* Configurador do Dono, Bot e Metadados EXIF */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Identidade do Bot e Repositório
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Qualquer alteração aqui atualiza instantaneamente <code className="font-mono text-xs text-slate-700">package.json</code>,{' '}
              <code className="font-mono text-xs text-slate-700">.env.example</code>,{' '}
              <code className="font-mono text-xs text-slate-700">src/config.ts</code> e os metadados das figurinhas.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetConfig}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar padrão
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label htmlFor="ownerName" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome do Dono
            </label>
            <input
              id="ownerName"
              type="text"
              value={config.ownerName}
              onChange={(e) => updateField('ownerName', e.target.value)}
              placeholder="nacht"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="ownerNumber" className="block text-xs font-medium text-slate-700 mb-1.5">
              WhatsApp do Dono (DDI + DDD + Número)
            </label>
            <input
              id="ownerNumber"
              type="text"
              value={config.ownerNumber}
              onChange={(e) => updateField('ownerNumber', e.target.value.replace(/\D/g, ''))}
              placeholder="5511999999999"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="botName" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome do Bot
            </label>
            <input
              id="botName"
              type="text"
              value={config.botName}
              onChange={(e) => updateField('botName', e.target.value)}
              placeholder="Raiden Turbo"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="stickerPack" className="block text-xs font-medium text-slate-700 mb-1.5">
              Pack das Figurinhas (EXIF)
            </label>
            <input
              id="stickerPack"
              type="text"
              value={config.stickerPack}
              onChange={(e) => updateField('stickerPack', e.target.value)}
              placeholder="Raiden Turbo"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="stickerAuthor" className="block text-xs font-medium text-slate-700 mb-1.5">
              Autor das Figurinhas (EXIF)
            </label>
            <input
              id="stickerAuthor"
              type="text"
              value={config.stickerAuthor}
              onChange={(e) => updateField('stickerAuthor', e.target.value)}
              placeholder="nacht"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prefix" className="block text-xs font-medium text-slate-700 mb-1.5">
                Prefixo
              </label>
              <input
                id="prefix"
                type="text"
                maxLength={3}
                value={config.prefix}
                onChange={(e) => updateField('prefix', e.target.value || '.')}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="pairingMode" className="block text-xs font-medium text-slate-700 mb-1.5">
                Conexão
              </label>
              <select
                id="pairingMode"
                value={config.pairingMode}
                onChange={(e) => updateField('pairingMode', e.target.value as 'qr' | 'code')}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              >
                <option value="qr">QR Code</option>
                <option value="code">Código (8 dígitos)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="githubUsername" className="block text-xs font-medium text-slate-700 mb-1.5">
              Usuário do GitHub
            </label>
            <input
              id="githubUsername"
              type="text"
              value={config.githubUsername}
              onChange={(e) => updateField('githubUsername', e.target.value)}
              placeholder="nacht"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="repoName" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome do Repositório
            </label>
            <input
              id="repoName"
              type="text"
              value={config.repoName}
              onChange={(e) => updateField('repoName', e.target.value)}
              placeholder="raiden-turbo"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>
        </div>
      </section>

      {/* Publicação no GitHub e Execução */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">
                  1. Subir para seu Repositório GitHub
                </h3>
              </div>
              <button
                type="button"
                onClick={() => copyText(gitScript, 'git')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {copiedBlock === 'git' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar comandos
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Baixe o arquivo <code className="font-mono text-xs text-slate-700">{config.repoName || 'raiden-turbo'}.zip</code>, crie um repositório vazio chamado{' '}
              <strong className="font-medium text-slate-800">{config.repoName || 'raiden-turbo'}</strong> no GitHub e execute:
            </p>
            <pre className="mt-4 p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>{gitScript}</code>
            </pre>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              Inclui <code className="font-mono">.gitignore</code> protegendo <code className="font-mono">session/</code> e <code className="font-mono">.env</code>
            </span>
            <button
              type="button"
              onClick={onDownloadZip}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar .zip pronto
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">
                  2. Instalar e Rodar (Node 22.13+ / Termux)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => copyText(runScript, 'run')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {copiedBlock === 'run' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Sem misturar yarn e npm. O SQLite nativo já vem embutido no Node.js 22.13+ (instale apenas <code className="font-mono text-xs text-slate-700">ffmpeg</code> para figurinhas animadas de vídeo).
            </p>
            <pre className="mt-4 p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>{runScript}</code>
            </pre>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>
              Dono no <code className="font-mono text-slate-700">{config.prefix}owner</code>:{' '}
              <strong className="text-slate-900">{config.ownerName}</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="text-emerald-700 hover:text-emerald-800 font-medium underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Testar comandos no simulador
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
