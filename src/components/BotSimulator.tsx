import { useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import type { BotConfig, CommandMeta } from '../data/botTypes';
import { renderDataUrlSticker } from '../utils/stickerCanvas';

interface BotSimulatorProps {
  config: BotConfig;
  commands: CommandMeta[];
}

interface SimMessage {
  id: string;
  sender: 'user' | 'bot';
  text?: string;
  stickerUrl?: string;
  stickerMeta?: string;
  time: string;
}

function nowTime() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function BotSimulator({ config, commands }: BotSimulatorProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<SimMessage[]>([
    {
      id: 'init-1',
      sender: 'bot',
      text: `⚡ ${config.botName} conectado!\n👑 Dono: ${config.ownerName}\n📦 ${commands.length} comandos prontos. Experimente enviar ${config.prefix}owner, ${config.prefix}menu stickers ou ${config.prefix}brat ${config.ownerName}`,
      time: nowTime(),
    },
  ]);

  const executeCommand = (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    const userMsg: SimMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: nowTime(),
    };

    const nextMessages: SimMessage[] = [userMsg];

    if (trimmed.startsWith(config.prefix)) {
      const withoutPrefix = trimmed.slice(config.prefix.length).trim();
      const [rawCmd, ...args] = withoutPrefix.split(/\s+/);
      const cmdName = (rawCmd || '').toLowerCase();
      const textArg = args.join(' ');

      const matched = commands.find(
        (c) => c.name === cmdName || (c.aliases || []).includes(cmdName)
      );

      let botReply: SimMessage;

      if (!matched) {
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `Comando "${config.prefix}${cmdName}" não encontrado. Use ${config.prefix}menu para listar os ${commands.length} comandos.`,
          time: nowTime(),
        };
      } else if (matched.name === 'owner') {
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `👑 Dono do Bot: ${config.ownerName}\n\n📱 Contato:\n• wa.me/${config.ownerNumber || '5511999999999'}`,
          time: nowTime(),
        };
      } else if (matched.name === 'ping') {
        const ms = (Math.random() * 8 + 4).toFixed(1);
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `🏓 Pong! Latência: ${ms}ms`,
          time: nowTime(),
        };
      } else if (matched.name === 'menu') {
        const filterCat = args[0]?.toUpperCase();
        const cats = ['STICKERS', 'MAIN', 'ADMIN', 'ECONOMY', 'PROFILE', 'TOOLS', 'FUN', 'ANIME'];
        let out = `⚡ ${config.botName} — ${commands.length} comandos\n👑 Dono: ${config.ownerName} | Prefixo: ${config.prefix}\n\n`;
        for (const cat of cats) {
          if (filterCat && cat !== filterCat) continue;
          const catCmds = commands.filter((c) => c.category === cat);
          out += `╭─「 ${cat} (${catCmds.length}) 」\n│ ${catCmds.map((c) => `${config.prefix}${c.name}`).join(', ')}\n╰──────────\n\n`;
        }
        botReply = { id: `b-${Date.now()}`, sender: 'bot', text: out.trim(), time: nowTime() };
      } else if (matched.name === 'help') {
        const target = commands.find(
          (c) => c.name === args[0]?.toLowerCase() || (c.aliases || []).includes(args[0]?.toLowerCase() || '')
        );
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: target
            ? `📖 Comando: ${config.prefix}${target.name}\n📂 Categoria: ${target.category}\n📝 Descrição: ${target.description}\n🔁 Aliases: ${target.aliases?.join(', ') || 'Nenhum'}\n💡 Uso: ${config.prefix}${target.name} ${target.usage || ''}\n⏳ Cooldown: ${target.cooldown}s`
            : `Use: ${config.prefix}help <comando> (ex: ${config.prefix}help sticker)`,
          time: nowTime(),
        };
      } else if (matched.name === 'brat') {
        const url = renderDataUrlSticker('brat', textArg || config.ownerName);
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          stickerUrl: url,
          stickerMeta: `Pack: ${config.stickerPack} · Autor: ${config.stickerAuthor}`,
          time: nowTime(),
        };
      } else if (matched.name === 'ttp') {
        const url = renderDataUrlSticker('ttp', textArg || config.botName);
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          stickerUrl: url,
          stickerMeta: `Pack: ${config.stickerPack} · Autor: ${config.stickerAuthor}`,
          time: nowTime(),
        };
      } else if (matched.name === 'attp') {
        const url = renderDataUrlSticker('attp', textArg || config.botName);
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          stickerUrl: url,
          stickerMeta: `Pack: ${config.stickerPack} · Autor: ${config.stickerAuthor}`,
          time: nowTime(),
        };
      } else if (matched.name === 'qc') {
        const url = renderDataUrlSticker('qc', textArg || `Rodando ${config.botName}!`, config.ownerName);
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          stickerUrl: url,
          stickerMeta: `Pack: ${config.stickerPack} · Autor: ${config.stickerAuthor}`,
          time: nowTime(),
        };
      } else if (matched.name === 'roll') {
        const sides = Math.max(2, Math.min(1000, parseInt(args[0] || '20') || 20));
        const val = Math.floor(Math.random() * sides) + 1;
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `🎲 Você rolou um d${sides} e tirou: ${val}`,
          time: nowTime(),
        };
      } else if (matched.name === 'slots') {
        const icons = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'];
        const r = [
          icons[Math.floor(Math.random() * icons.length)],
          icons[Math.floor(Math.random() * icons.length)],
          icons[Math.floor(Math.random() * icons.length)],
        ];
        const win = r[0] === r[1] || r[1] === r[2] || r[0] === r[2];
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `🎰 [ ${r.join(' | ')} ]\n${win ? '🏆 Você ganhou no caça-níquel!' : '💸 Não foi dessa vez.'}`,
          time: nowTime(),
        };
      } else if (matched.name === 'status') {
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `📊 Status — ${config.botName}\n\n👑 Dono: ${config.ownerName}\n⚙️ Runtime: Node.js 22+ (SQLite WAL)\n🎨 EXIF Padrão: ${config.stickerPack} / ${config.stickerAuthor}\n📦 Comandos ativos: ${commands.length}`,
          time: nowTime(),
        };
      } else {
        botReply = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `✅ Comando ${config.prefix}${matched.name} (${matched.category}) pronto no repositório.\nDescrição: ${matched.description}`,
          time: nowTime(),
        };
      }

      nextMessages.push(botReply);
    }

    setMessages((prev) => [...prev, ...nextMessages]);
    setInput('');
  };

  const quickCommands = [
    `${config.prefix}owner`,
    `${config.prefix}menu stickers`,
    `${config.prefix}brat ${config.ownerName} turbo`,
    `${config.prefix}attp ${config.botName}`,
    `${config.prefix}qc Bot configurado por ${config.ownerName}`,
    `${config.prefix}help sticker`,
    `${config.prefix}ping`,
    `${config.prefix}slots 100`,
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Painel de comandos rápidos */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Atalhos de Teste</h2>
          <p className="mt-1 text-xs text-slate-500">
            Clique em um comando abaixo para testar as respostas do bot e os geradores de figurinha em tempo real.
          </p>

          <div className="mt-4 space-y-2">
            {quickCommands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => executeCommand(cmd)}
                className="w-full text-left px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-mono text-slate-800 transition-colors truncate"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMessages([])}
          className="mt-6 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-600 border border-slate-200 hover:border-red-200 rounded-lg transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Limpar conversa
        </button>
      </div>

      {/* Janela do chat simulado */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[540px] max-h-[640px]">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">{config.botName}</p>
            <p className="text-xs text-slate-400">
              Dono: {config.ownerName} · Prefixo {config.prefix}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {commands.length} cmds
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-100/80">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              Envie um comando abaixo para iniciar a simulação.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm ${
                    m.sender === 'user'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {m.text && (
                    <p className="whitespace-pre-wrap break-words leading-relaxed text-xs sm:text-sm font-sans">
                      {m.text}
                    </p>
                  )}
                  {m.stickerUrl && (
                    <div className="space-y-1.5">
                      <img
                        src={m.stickerUrl}
                        alt="Figurinha gerada no simulador"
                        referrerPolicy="no-referrer"
                        className="w-40 h-40 object-contain rounded-lg checkerboard-bg border border-slate-200"
                      />
                      {m.stickerMeta && (
                        <p className="text-[11px] text-slate-500">{m.stickerMeta}</p>
                      )}
                    </div>
                  )}
                  <p
                    className={`mt-1 text-[10px] text-right tabular-nums ${
                      m.sender === 'user' ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {m.time}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeCommand(input);
          }}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Digite um comando (ex: ${config.prefix}brat ${config.ownerName})...`}
            className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
}
