import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Clock, Play } from 'lucide-react';
import { PriceTag } from '@/components/flights/PriceTag';
import { alertsApi, scrapingApi, type Alert, type Price } from '@/api/client';

export function AlertCard({ alert }: { alert: Alert }) {
  const navigate = useNavigate();
  const [bestPrice, setBestPrice] = useState<Price | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    alertsApi.bestPrice(alert.id).then(setBestPrice).catch(() => {});
  }, [alert.id]);

  const originCodes = alert.origins.map((o) => o.iata_code).join(', ');
  const destLabels = alert.destinations.map((d) => {
    if (d.group) return d.group.name;
    if (d.airport) return d.airport.iata_code;
    return '?';
  }).join(', ');

  const handleRun = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setRunning(true);
    try {
      await scrapingApi.runAlert(alert.id);
    } catch {
      // silent
    } finally {
      setRunning(false);
      alertsApi.bestPrice(alert.id).then(setBestPrice).catch(() => {});
    }
  };

  return (
    <div
      onClick={() => navigate(`/alerts/${alert.id}`)}
      className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-4 hover:border-[#007acc] transition-colors cursor-pointer"
    >
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-sm font-semibold text-[#d4d4d4] truncate">{alert.name}</h3>
        <span
          className={`px-2 py-0.5 text-[10px] rounded font-medium ${
            alert.is_active ? 'bg-[#4ec9b0]/20 text-[#4ec9b0]' : 'bg-[#808080]/20 text-[#808080]'
          }`}
        >
          {alert.is_active ? 'Ativo' : 'Inativo'}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-[#808080] mb-3">
        <Plane className="w-3 h-3" />
        <span>{originCodes}</span>
        <span className="text-[#007acc]">→</span>
        <span className="truncate">{destLabels}</span>
      </div>

      <div className="flex items-end justify-between">
        {bestPrice ? (
          <div>
            <div className="text-[10px] text-[#808080] mb-0.5">Menor preco</div>
            <PriceTag value={Number(bestPrice.price)} size="md" />
          </div>
        ) : (
          <div className="text-xs text-[#808080]">Sem resultados ainda</div>
        )}

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-[10px] text-[#808080]">
            <Clock className="w-3 h-3" />
            <span>Max {alert.max_stops === 0 ? 'direto' : `${alert.max_stops} escala`}</span>
          </div>

          <button
            onClick={handleRun}
            disabled={running || !alert.is_active}
            title="Rodar busca agora"
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded transition-colors bg-[#007acc]/10 text-[#007acc] hover:bg-[#007acc]/25 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Play className={`w-3 h-3 ${running ? 'animate-pulse' : ''}`} />
            {running ? 'Buscando...' : 'Rodar'}
          </button>
        </div>
      </div>
    </div>
  );
}
