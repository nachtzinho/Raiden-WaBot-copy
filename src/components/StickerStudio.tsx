import { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Upload } from 'lucide-react';
import type { BotConfig } from '../data/botTypes';
import {
  downloadCanvasSticker,
  renderBratToCanvas,
  renderImageToCanvas,
  renderQuoteToCanvas,
  renderTtpToCanvas,
  type BratTheme,
  type ImageFitMode,
  type StickerMode,
  type TtpStyle,
} from '../utils/stickerCanvas';

interface StickerStudioProps {
  config: BotConfig;
}

export function StickerStudio({ config }: StickerStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<StickerMode>('brat');
  const [bratText, setBratText] = useState(`${config.ownerName} turbo`);
  const [bratTheme, setBratTheme] = useState<BratTheme>('classic');

  const [ttpText, setTtpText] = useState(`${config.botName}`);
  const [ttpStyle, setTtpStyle] = useState<TtpStyle>('gradient');

  const [quoteAuthor, setQuoteAuthor] = useState(config.ownerName || 'nacht');
  const [quoteText, setQuoteText] = useState('Bot atualizado com 12 comandos de figurinha e rodando liso!');

  const [uploadedImg, setUploadedImg] = useState<HTMLImageElement | null>(null);
  const [uploadedName, setUploadedName] = useState<string>('');
  const [imageFit, setImageFit] = useState<ImageFitMode>('crop');
  const [withBorder, setWithBorder] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (mode === 'brat') {
      renderBratToCanvas(canvas, bratText, bratTheme);
    } else if (mode === 'ttp') {
      renderTtpToCanvas(canvas, ttpText, ttpStyle);
    } else if (mode === 'qc') {
      renderQuoteToCanvas(canvas, quoteAuthor, quoteText);
    } else if (mode === 'image') {
      if (uploadedImg) {
        renderImageToCanvas(canvas, uploadedImg, imageFit, withBorder);
      } else {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          canvas.width = 512;
          canvas.height = 512;
          ctx.clearRect(0, 0, 512, 512);
        }
      }
    }
  }, [mode, bratText, bratTheme, ttpText, ttpStyle, quoteAuthor, quoteText, uploadedImg, imageFit, withBorder]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setUploadedImg(img);
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const equivalentCommand = (() => {
    if (mode === 'brat') return `${config.prefix}brat ${bratText || 'texto'}`;
    if (mode === 'ttp') return `${config.prefix}${ttpStyle === 'gradient' ? 'attp' : 'ttp'} ${ttpText || 'texto'}`;
    if (mode === 'qc') return `${config.prefix}qc ${quoteText || 'mensagem'}`;
    if (imageFit === 'circle') return `${config.prefix}scircle ${config.stickerPack} | ${config.stickerAuthor}`;
    if (imageFit === 'crop') return `${config.prefix}scrop ${config.stickerPack} | ${config.stickerAuthor}`;
    return `${config.prefix}s ${config.stickerPack} | ${config.stickerAuthor}`;
  })();

  const canDownload = mode !== 'image' || Boolean(uploadedImg);

  return (
    <div className="space-y-6">
      {/* Barra de modos */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(
            [
              ['brat', 'BRAT (.brat)'],
              ['ttp', 'Texto (.ttp / .attp)'],
              ['qc', 'Citação (.qc)'],
              ['image', 'Imagem (.s / .scrop / .scircle)'],
            ] as Array<[StickerMode, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500">
          EXIF padrão: <strong className="text-slate-800">{config.stickerPack}</strong> ·{' '}
          <strong className="text-slate-800">{config.stickerAuthor}</strong>
        </div>
      </div>

      {/* Área principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Controles */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Gerador de Figurinhas 512×512
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Teste o mesmo motor visual incluído no arquivo{' '}
                <code className="font-mono text-xs text-slate-700">src/commands/stickers.ts</code> e baixe em WebP pronto para WhatsApp.
              </p>
            </div>

            {mode === 'brat' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="bratInput" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Texto da figurinha BRAT
                  </label>
                  <textarea
                    id="bratInput"
                    rows={3}
                    maxLength={90}
                    value={bratText}
                    onChange={(e) => setBratText(e.target.value)}
                    placeholder="digite o texto..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">Fundo</span>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        ['classic', 'Verde Clássico'],
                        ['white', 'Branco'],
                        ['dark', 'Escuro'],
                      ] as Array<[BratTheme, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBratTheme(id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          bratTheme === id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {mode === 'ttp' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="ttpInput" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Texto transparente com contorno
                  </label>
                  <textarea
                    id="ttpInput"
                    rows={3}
                    maxLength={80}
                    value={ttpText}
                    onChange={(e) => setTtpText(e.target.value)}
                    placeholder="Escreva a frase..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">Estilo da tipografia</span>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        ['white', 'Branco (.ttp)'],
                        ['gradient', 'Gradiente (.attp)'],
                        ['gold', 'Dourado'],
                      ] as Array<[TtpStyle, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTtpStyle(id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          ttpStyle === id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {mode === 'qc' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="qcAuthor" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nome exibido no balão
                  </label>
                  <input
                    id="qcAuthor"
                    type="text"
                    maxLength={24}
                    value={quoteAuthor}
                    onChange={(e) => setQuoteAuthor(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="qcText" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Mensagem da citação
                  </label>
                  <textarea
                    id="qcText"
                    rows={3}
                    maxLength={120}
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
              </div>
            )}

            {mode === 'image' && (
              <div className="space-y-4">
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex flex-col items-center justify-center gap-2 py-7 px-4 border border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors text-slate-600"
                  >
                    <Upload className="w-5 h-5 text-slate-400" />
                    <span className="text-sm font-medium text-slate-800">
                      {uploadedName ? `Arquivo: ${uploadedName}` : 'Selecionar imagem do dispositivo'}
                    </span>
                    <span className="text-xs text-slate-500">PNG, JPG ou WebP · saída 512×512</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="block text-xs font-medium text-slate-700 mb-1.5">Enquadramento</span>
                    <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(
                        [
                          ['contain', 'Inteira (.s)'],
                          ['crop', 'Recorte 1:1 (.scrop)'],
                          ['circle', 'Redonda (.scircle)'],
                        ] as Array<[ImageFitMode, string]>
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setImageFit(id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            imageFit === id
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-5">
                    <input
                      type="checkbox"
                      checked={withBorder}
                      onChange={(e) => setWithBorder(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    Borda branca
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="text-xs text-slate-500">
              Comando equivalente no WhatsApp:
              <code className="block mt-1.5 px-3 py-2 rounded-lg bg-slate-900 text-emerald-400 font-mono text-xs overflow-x-auto">
                {equivalentCommand}
              </code>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canDownload}
                onClick={() =>
                  canvasRef.current &&
                  downloadCanvasSticker(canvasRef.current, `${config.ownerName || 'nacht'}-${mode}`, 'webp')
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar WebP (512×512)
              </button>
              <button
                type="button"
                disabled={!canDownload}
                onClick={() =>
                  canvasRef.current &&
                  downloadCanvasSticker(canvasRef.current, `${config.ownerName || 'nacht'}-${mode}`, 'png')
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar PNG
              </button>
            </div>
          </div>
        </div>

        {/* Preview 512x512 */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center">
          <div className="w-full max-w-[340px] aspect-square rounded-xl border border-slate-200 checkerboard-bg overflow-hidden flex items-center justify-center relative">
            <canvas
              ref={canvasRef}
              className={`w-full h-full object-contain ${mode === 'image' && !uploadedImg ? 'hidden' : 'block'}`}
            />
            {mode === 'image' && !uploadedImg && (
              <div className="text-center px-6 text-slate-500">
                <ImageIcon className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">Nenhuma imagem carregada</p>
                <p className="text-xs mt-1">
                  Envie uma foto ao lado para testar os cortes de figurinha.
                </p>
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <span className="tabular-nums">512 × 512 px</span>
            <span aria-hidden="true">·</span>
            <span>WebP Transparente</span>
            <span aria-hidden="true">·</span>
            <span>Autor: {config.stickerAuthor || 'nacht'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
