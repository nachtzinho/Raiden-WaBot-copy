import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen } from 'lucide-react';
import type { RepoFile } from '../data/botTypes';

interface RepoExplorerProps {
  files: RepoFile[];
  repoName: string;
}

export function RepoExplorer({ files, repoName }: RepoExplorerProps) {
  const [selectedPath, setSelectedPath] = useState<string>('src/commands/stickers.ts');
  const [copied, setCopied] = useState(false);

  const selectedFile = useMemo(
    () => files.find((f) => f.path === selectedPath) || files[0],
    [files, selectedPath]
  );

  const grouped = useMemo(() => {
    const groups: Record<string, RepoFile[]> = {
      'Raiz do Repositório': [],
      'src/': [],
      'src/core/': [],
      'src/commands/': [],
    };
    for (const file of files) {
      if (file.path.startsWith('src/commands/')) groups['src/commands/'].push(file);
      else if (file.path.startsWith('src/core/')) groups['src/core/'].push(file);
      else if (file.path.startsWith('src/')) groups['src/'].push(file);
      else groups['Raiz do Repositório'].push(file);
    }
    return groups;
  }, [files]);

  const lines = useMemo(() => selectedFile.content.split('\n'), [selectedFile]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([selectedFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedFile.path.split('/').pop() || 'file.ts';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const sizeKb = (new Blob([selectedFile.content]).size / 1024).toFixed(1);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
      {/* Árvore de arquivos */}
      <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 p-4 overflow-y-auto max-h-[680px]">
        <div className="flex items-center gap-2 pb-3 mb-3 border-b border-slate-200 text-xs font-semibold text-slate-700">
          <FolderOpen className="w-4 h-4 text-slate-500" />
          <span className="font-mono truncate">{repoName || 'raiden-turbo'}/</span>
          <span className="ml-auto text-slate-400 font-normal tabular-nums">{files.length}</span>
        </div>

        <div className="space-y-4">
          {Object.entries(grouped).map(([folder, folderFiles]) => (
            <div key={folder}>
              <p className="px-2 mb-1.5 text-xs font-medium text-slate-500">{folder}</p>
              <ul className="space-y-0.5">
                {folderFiles.map((file) => {
                  const fileName = file.path.split('/').pop() || file.path;
                  const active = file.path === selectedFile.path;
                  return (
                    <li key={file.path}>
                      <button
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-mono transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white font-medium'
                            : 'text-slate-700 hover:bg-slate-200/70'
                        }`}
                      >
                        <FileCode2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-emerald-100' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{fileName}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </aside>

      {/* Visualizador de código */}
      <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="min-w-0">
            <p className="text-sm font-mono font-medium text-slate-900 truncate">
              {selectedFile.path}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedFile.summary} · <span className="tabular-nums">{lines.length} linhas</span> ·{' '}
              <span className="tabular-nums">{sizeKb} KB</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar código
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadSingle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar arquivo
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-950 text-slate-100 overflow-auto max-h-[600px] p-4 font-mono text-xs leading-6">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, index) => (
                <tr key={index} className="hover:bg-slate-900/80">
                  <td className="select-none pr-4 text-right text-slate-600 tabular-nums align-top w-10">
                    {index + 1}
                  </td>
                  <td className="whitespace-pre text-slate-200">{line || ' '}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
