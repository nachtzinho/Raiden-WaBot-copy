import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { CommandCategory, CommandMeta } from '../data/botTypes';

interface CommandsTableProps {
  commands: CommandMeta[];
  prefix: string;
}

const CATEGORIES: Array<'TODOS' | CommandCategory> = [
  'TODOS',
  'STICKERS',
  'MAIN',
  'ADMIN',
  'ECONOMY',
  'PROFILE',
  'TOOLS',
  'FUN',
  'ANIME',
];

export function CommandsTable({ commands, prefix }: CommandsTableProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'TODOS' | CommandCategory>('TODOS');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commands.filter((cmd) => {
      if (category !== 'TODOS' && cmd.category !== category) return false;
      if (!q) return true;
      return (
        cmd.name.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        (cmd.aliases || []).some((a) => a.toLowerCase().includes(q)) ||
        cmd.category.toLowerCase().includes(q)
      );
    });
  }, [commands, query, category]);

  return (
    <div className="space-y-4">
      {/* Filtros e busca */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'TODOS'
                ? commands.length
                : commands.filter((c) => c.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'TODOS' ? `Todos (${count})` : `${cat} (${count})`}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar comando, alias ou função..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Tabela de alta densidade */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-slate-800">Nenhum comando encontrado</p>
            <p className="mt-1 text-xs text-slate-500">
              Tente limpar a busca ou trocar a categoria selecionada.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('TODOS');
              }}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              Mostrar todos os {commands.length} comandos
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Comando</th>
                  <th className="py-3 px-4 whitespace-nowrap">Aliases</th>
                  <th className="py-3 px-4 whitespace-nowrap">Categoria</th>
                  <th className="py-3 px-4">Descrição</th>
                  <th className="py-3 px-4 whitespace-nowrap">Permissão</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Cooldown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((cmd) => (
                  <tr key={cmd.name} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {prefix}
                      {cmd.name}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {cmd.aliases?.length
                        ? cmd.aliases.map((a) => `${prefix}${a}`).join(', ')
                        : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-600 whitespace-nowrap">
                      {cmd.category}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700 leading-relaxed min-w-[260px]">
                      <span>{cmd.description}</span>
                      {cmd.usage && (
                        <span className="ml-2 font-mono text-[11px] text-slate-400">
                          {cmd.usage}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {cmd.permissions}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {cmd.cooldown}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
