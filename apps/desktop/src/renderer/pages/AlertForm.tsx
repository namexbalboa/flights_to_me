import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  alertsApi,
  groupsApi,
  settingsApi,
  airportsApi,
  scrapingApi,
  type Airport,
  type AlertSchedule,
  type DestinationGroup,
} from '@/api/client';
import { AirportSearch } from '@/components/alerts/AirportSearch';
import { SchedulePicker } from '@/components/alerts/SchedulePicker';

type DestMode = 'group' | 'airport';
type DestEntry = { type: 'airport'; airport: Airport } | { type: 'group'; group: DestinationGroup };

export function AlertForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [name, setName] = useState('');
  const [priceLimit, setPriceLimit] = useState(500);
  const [maxStops, setMaxStops] = useState(1);
  const [origins, setOrigins] = useState<Airport[]>([]);
  const [destMode, setDestMode] = useState<DestMode>('group');
  const [destinations, setDestinations] = useState<DestEntry[]>([]);
  const [schedules, setSchedules] = useState<AlertSchedule[]>([]);
  const [groups, setGroups] = useState<DestinationGroup[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [runImmediately, setRunImmediately] = useState(false);
  const [scraping, setScraping] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const groupsData = await groupsApi.list();
        setGroups(Array.isArray(groupsData) ? groupsData : []);

        if (isEdit) {
          const alert = await alertsApi.get(Number(id));
          setName(alert.name);
          setPriceLimit(Number(alert.price_limit));
          setMaxStops(alert.max_stops);
          setOrigins(alert.origins);
          setSchedules(alert.schedules);
          const dests: DestEntry[] = alert.destinations.map((d) => {
            if (d.group) return { type: 'group' as const, group: d.group };
            return { type: 'airport' as const, airport: d.airport! };
          });
          setDestinations(dests);
          setDestMode(dests.length > 0 && dests[0].type === 'airport' ? 'airport' : 'group');
        } else {
          const setting = await settingsApi.get('default_origin_airports');
          const codes: string[] = JSON.parse(setting.value);
          const airports = await airportsApi.search();
          setOrigins(airports.filter((a) => codes.includes(a.iata_code)));
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id, isEdit]);

  const addGroupDest = (group: DestinationGroup) => {
    if (!destinations.some((d) => d.type === 'group' && d.group.id === group.id)) {
      setDestinations([...destinations, { type: 'group', group }]);
    }
  };

  const addAirportDest = (airport: Airport) => {
    if (!destinations.some((d) => d.type === 'airport' && d.airport.id === airport.id)) {
      setDestinations([...destinations, { type: 'airport', airport }]);
    }
  };

  const removeDest = (index: number) => {
    setDestinations(destinations.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      name,
      price_limit: priceLimit,
      max_stops: maxStops,
      origin_ids: origins.map((o) => o.id),
      destinations: destinations.map((d) =>
        d.type === 'group' ? { group_id: d.group.id } : { airport_id: d.airport.id },
      ),
      schedules: schedules.map(({ direction, day_of_week, time_start, time_end }) => ({
        direction, day_of_week, time_start, time_end,
      })),
    };

    try {
      let savedAlert;
      if (isEdit) {
        savedAlert = await alertsApi.update(Number(id), payload);
      } else {
        savedAlert = await alertsApi.create(payload);
      }

      if (runImmediately && savedAlert?.id) {
        setSaving(false);
        setScraping(true);
        try {
          await scrapingApi.runAlert(savedAlert.id);
        } catch {
          // silent
        } finally {
          setScraping(false);
        }
      }

      navigate('/');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-[#808080] text-sm">Carregando...</div>;
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-lg font-semibold mb-6">{isEdit ? 'Editar Alerta' : 'Novo Alerta'}</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic info */}
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 space-y-4">
          <h2 className="text-xs font-semibold text-[#007acc] uppercase tracking-wider">Informacoes Basicas</h2>

          <div>
            <label className="block text-xs text-[#808080] mb-1">Nome do Alerta</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#d4d4d4] outline-none focus:border-[#007acc]"
              placeholder="Ex: SP para Praias do Nordeste"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#808080] mb-1">Limite de Preco (R$)</label>
              <input
                type="number"
                value={priceLimit}
                onChange={(e) => setPriceLimit(Number(e.target.value))}
                min={0}
                step={50}
                className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#4ec9b0] outline-none focus:border-[#007acc]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#808080] mb-1">Max Escalas</label>
              <select
                value={maxStops}
                onChange={(e) => setMaxStops(Number(e.target.value))}
                className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#d4d4d4] outline-none focus:border-[#007acc]"
              >
                <option value={0}>Direto</option>
                <option value={1}>Ate 1 escala</option>
                <option value={2}>Ate 2 escalas</option>
              </select>
            </div>
          </div>
        </div>

        {/* Origins */}
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-semibold text-[#007acc] uppercase tracking-wider">Aeroportos de Origem</h2>
          <AirportSearch selected={origins} onChange={setOrigins} placeholder="Buscar origem..." />
        </div>

        {/* Destinations */}
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#007acc] uppercase tracking-wider">Destinos</h2>
            <div className="flex bg-[#1e1e1e] border border-[#3c3c3c] rounded overflow-hidden">
              <button
                type="button"
                onClick={() => { setDestMode('group'); setDestinations([]); }}
                className={`px-3 py-1 text-xs font-medium transition-colors ${
                  destMode === 'group' ? 'bg-[#007acc] text-white' : 'text-[#808080] hover:text-[#d4d4d4]'
                }`}
              >
                Grupo
              </button>
              <button
                type="button"
                onClick={() => { setDestMode('airport'); setDestinations([]); }}
                className={`px-3 py-1 text-xs font-medium transition-colors ${
                  destMode === 'airport' ? 'bg-[#007acc] text-white' : 'text-[#808080] hover:text-[#d4d4d4]'
                }`}
              >
                Aeroportos
              </button>
            </div>
          </div>

          {/* Selected */}
          {destinations.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {destinations.map((d, i) => (
                <span
                  key={i}
                  className={`flex items-center gap-1 px-2 py-1 text-xs rounded ${
                    d.type === 'group' ? 'bg-[#007acc]/20 text-[#007acc] border border-[#007acc]/40' : 'bg-[#007acc] text-white'
                  }`}
                >
                  {d.type === 'group' ? `${d.group.name} (${d.group.airports.length})` : d.airport.iata_code}
                  <button type="button" onClick={() => removeDest(i)} className="ml-1 hover:text-red-300">x</button>
                </span>
              ))}
            </div>
          )}

          {destMode === 'group' ? (
            <div>
              <label className="block text-xs text-[#808080] mb-1">Selecione um grupo de destinos</label>
              <select
                onChange={(e) => {
                  const g = groups.find((g) => g.id === Number(e.target.value));
                  if (g) addGroupDest(g);
                  e.target.value = '';
                }}
                defaultValue=""
                className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#d4d4d4] outline-none focus:border-[#007acc]"
              >
                <option value="" disabled>Selecionar grupo...</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name} ({g.airports.length} aeroportos)</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs text-[#808080] mb-1">Selecione aeroportos individuais</label>
              <AirportSearch
                selected={destinations.filter((d) => d.type === 'airport').map((d) => (d as any).airport)}
                onChange={(airports) => {
                  const last = airports[airports.length - 1];
                  if (last) addAirportDest(last);
                }}
                placeholder="Buscar destino..."
              />
            </div>
          )}
        </div>

        {/* Schedule */}
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4">
          <SchedulePicker schedules={schedules} onChange={setSchedules} />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4 justify-between">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <button
              type="button"
              role="switch"
              aria-checked={runImmediately}
              onClick={() => setRunImmediately(!runImmediately)}
              className={`relative w-9 h-5 rounded-full transition-colors ${
                runImmediately ? 'bg-[#007acc]' : 'bg-[#3c3c3c]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                  runImmediately ? 'translate-x-4' : ''
                }`}
              />
            </button>
            <span className="text-xs text-[#808080]">Buscar imediatamente ao salvar</span>
          </label>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 text-sm border border-[#3c3c3c] text-[#808080] rounded hover:bg-[#2a2d2e] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || scraping}
              className="px-6 py-2 text-sm bg-[#007acc] text-white rounded hover:bg-[#1a8ad4] transition-colors disabled:opacity-50"
            >
              {scraping ? 'Buscando voos...' : saving ? 'Salvando...' : runImmediately ? 'Salvar e Buscar' : 'Salvar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
