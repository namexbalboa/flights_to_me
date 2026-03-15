import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { groupsApi, type DestinationGroup } from '@/api/client';

const ICON_MAP: Record<string, string> = {
  beach: '\u{1F3D6}', mountain: '\u{26F0}', city: '\u{1F3D9}', plane: '\u{2708}',
  coffee: '\u{2615}', flag: '\u{1F1F5}\u{1F1F9}', landmark: '\u{1F3DB}', star: '\u{2B50}',
  temple: '\u{26E9}', palm: '\u{1F334}', globe: '\u{1F30D}', leaf: '\u{1F33F}',
};

export function DestinationGroups() {
  const [groups, setGroups] = useState<DestinationGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    groupsApi
      .list()
      .then((data) => setGroups(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message || 'Erro ao conectar na API'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Excluir grupo "${name}"?`)) return;
    await groupsApi.remove(id);
    load();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-semibold">Grupos de Destino</h1>
        <Link
          to="/groups/new"
          className="flex items-center gap-1.5 px-4 py-2 bg-[#007acc] text-white text-sm rounded hover:bg-[#1a8ad4] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Grupo
        </Link>
      </div>

      {loading ? (
        <div className="text-[#808080] text-sm">Carregando...</div>
      ) : error ? (
        <div className="text-center py-16 text-[#f44747]">
          <p className="text-sm">{error}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group) => (
            <div
              key={group.id}
              className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 hover:border-[#007acc] transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{ICON_MAP[group.icon] || '\u{2708}'}</span>
                  <h3 className="text-sm font-semibold text-[#d4d4d4]">{group.name}</h3>
                </div>
                <div className="flex gap-1">
                  <Link to={`/groups/${group.id}/edit`} className="p-1 text-[#808080] hover:text-[#007acc]">
                    <Pencil className="w-3.5 h-3.5" />
                  </Link>
                  <button onClick={() => handleDelete(group.id, group.name)} className="p-1 text-[#808080] hover:text-[#f44747]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {group.description && (
                <p className="text-xs text-[#808080] mb-3">{group.description}</p>
              )}

              <div className="flex flex-wrap gap-1">
                {group.airports.map((a) => (
                  <span
                    key={a.id}
                    className="px-1.5 py-0.5 text-[10px] font-mono bg-[#1e1e1e] text-[#007acc] border border-[#3c3c3c] rounded"
                  >
                    {a.iata_code}
                  </span>
                ))}
              </div>

              <div className="text-[10px] text-[#808080] mt-2">
                {group.airports.length} aeroporto{group.airports.length !== 1 ? 's' : ''}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
