import { useState, useEffect } from 'react';
import { settingsApi, airportsApi, type Airport } from '@/api/client';
import { AirportSearch } from '@/components/alerts/AirportSearch';

export function SettingsPage() {
  const [origins, setOrigins] = useState<Airport[]>([]);
  const [interval, setInterval_] = useState('30');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      settingsApi.get('default_origin_airports'),
      settingsApi.get('scraping_interval_minutes'),
      airportsApi.search(),
    ]).then(([originSetting, intervalSetting, allAirports]) => {
      const codes: string[] = JSON.parse(originSetting.value);
      setOrigins(allAirports.filter((a) => codes.includes(a.iata_code)));
      setInterval_(intervalSetting.value);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    const codes = origins.map((o) => o.iata_code);
    await settingsApi.update('default_origin_airports', JSON.stringify(codes));
    await settingsApi.update('scraping_interval_minutes', interval);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <div className="p-6 text-[#808080]">Carregando...</div>;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-lg font-semibold mb-6">Configuracoes</h1>

      <div className="space-y-6">
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-semibold text-[#007acc] uppercase tracking-wider">Aeroportos de Origem Padrao</h2>
          <p className="text-xs text-[#808080]">Novos alertas serao pre-preenchidos com estas origens.</p>
          <AirportSearch selected={origins} onChange={setOrigins} placeholder="Buscar aeroporto..." />
        </div>

        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 space-y-3">
          <h2 className="text-xs font-semibold text-[#007acc] uppercase tracking-wider">Intervalo de Scraping</h2>
          <p className="text-xs text-[#808080]">Tempo de espera (em minutos) entre cada alerta durante o scraping.</p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={interval}
              onChange={(e) => setInterval_(e.target.value)}
              min={5}
              max={120}
              className="w-24 bg-[#1e1e1e] border border-[#3c3c3c] rounded px-3 py-2 text-sm text-[#d4d4d4] outline-none focus:border-[#007acc]"
            />
            <span className="text-xs text-[#808080]">minutos</span>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          {saved && <span className="text-xs text-[#4ec9b0]">Salvo com sucesso!</span>}
          <button
            onClick={handleSave}
            className="px-6 py-2 text-sm bg-[#007acc] text-white rounded hover:bg-[#1a8ad4] transition-colors"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
