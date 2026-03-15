import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { groupsApi, type Airport } from '@/api/client';
import { AirportSearch } from '@/components/alerts/AirportSearch';

const ICONS = [
  { value: 'beach', label: 'Praia' }, { value: 'mountain', label: 'Montanha' },
  { value: 'city', label: 'Cidade' }, { value: 'plane', label: 'Aviao' },
  { value: 'coffee', label: 'Cafe' }, { value: 'flag', label: 'Bandeira' },
  { value: 'landmark', label: 'Monumento' }, { value: 'star', label: 'Estrela' },
  { value: 'temple', label: 'Templo' }, { value: 'palm', label: 'Palmeira' },
  { value: 'globe', label: 'Globo' }, { value: 'leaf', label: 'Folha' },
];

export function GroupForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('plane');
  const [airports, setAirports] = useState<Airport[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit) {
      groupsApi.get(Number(id)).then((g) => {
        setName(g.name);
        setDescription(g.description || '');
        setIcon(g.icon || 'plane');
        setAirports(g.airports);
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { name, description, icon, airport_ids: airports.map((a) => a.id) };
    try {
      if (isEdit) {
        await groupsApi.update(Number(id), payload);
      } else {
        await groupsApi.create(payload);
      }
      navigate('/groups');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-lg font-semibold mb-6">{isEdit ? 'Editar Grupo' : 'Novo Grupo'}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 space-y-4">
          <div>
            <label className="block text-xs text-[#808080] mb-1">Nome</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#d4d4d4] outline-none focus:border-[#007acc]"
              placeholder="Ex: Praias do Nordeste"
            />
          </div>

          <div>
            <label className="block text-xs text-[#808080] mb-1">Descricao</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#d4d4d4] outline-none focus:border-[#007acc]"
              placeholder="Destinos de praia no litoral nordestino"
            />
          </div>

          <div>
            <label className="block text-xs text-[#808080] mb-1">Icone</label>
            <select
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#d4d4d4] outline-none focus:border-[#007acc]"
            >
              {ICONS.map((i) => (
                <option key={i.value} value={i.value}>{i.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-semibold text-[#007acc] uppercase tracking-wider">Aeroportos do Grupo</h2>
          <AirportSearch selected={airports} onChange={setAirports} />
        </div>

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={() => navigate('/groups')}
            className="px-4 py-2 text-sm border border-[#3c3c3c] text-[#808080] rounded hover:bg-[#2a2d2e] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 text-sm bg-[#007acc] text-white rounded hover:bg-[#1a8ad4] transition-colors disabled:opacity-50"
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}
