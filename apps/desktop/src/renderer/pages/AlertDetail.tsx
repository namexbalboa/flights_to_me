import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Pencil, Trash2, ExternalLink } from 'lucide-react';
import { alertsApi, type Alert, type Flight } from '@/api/client';
import { PriceTag } from '@/components/flights/PriceTag';
import { formatDate, DAY_NAMES } from '@/lib/utils';

export function AlertDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [alert, setAlert] = useState<Alert | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);

  useEffect(() => {
    if (!id) return;
    alertsApi.get(Number(id)).then(setAlert);
    alertsApi.flights(Number(id)).then(setFlights);
  }, [id]);

  if (!alert) return <div className="p-6 text-[#808080]">Carregando...</div>;

  const handleToggle = async () => {
    const updated = await alertsApi.toggle(alert.id);
    setAlert(updated);
  };

  const handleDelete = async () => {
    if (!confirm('Tem certeza que deseja excluir este alerta?')) return;
    await alertsApi.remove(alert.id);
    navigate('/');
  };

  const destLabels = alert.destinations.map((d) => {
    if (d.group) return `${d.group.name} (${d.group.airports.length} aeroportos)`;
    if (d.airport) return `${d.airport.iata_code} - ${d.airport.city}`;
    return '?';
  });

  // Sort flights by cheapest price
  const sortedFlights = [...flights].sort((a, b) => {
    const aPrice = a.prices.length > 0 ? Math.min(...a.prices.map((p) => Number(p.price))) : Infinity;
    const bPrice = b.prices.length > 0 ? Math.min(...b.prices.map((p) => Number(p.price))) : Infinity;
    return aPrice - bPrice;
  });

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-lg font-semibold">{alert.name}</h1>
          <p className="text-xs text-[#808080] mt-1">
            {alert.origins.map((o) => o.iata_code).join(', ')} → {destLabels.join(' | ')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggle}
            className={`px-3 py-1.5 text-xs rounded font-medium transition-colors ${
              alert.is_active
                ? 'bg-[#4ec9b0]/20 text-[#4ec9b0] hover:bg-[#4ec9b0]/30'
                : 'bg-[#808080]/20 text-[#808080] hover:bg-[#808080]/30'
            }`}
          >
            {alert.is_active ? 'Ativo' : 'Inativo'}
          </button>
          <Link
            to={`/alerts/${alert.id}/edit`}
            className="p-2 text-[#808080] hover:text-[#007acc] transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </Link>
          <button onClick={handleDelete} className="p-2 text-[#808080] hover:text-[#f44747] transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-3">
          <div className="text-[10px] text-[#808080] mb-1">Limite de Preco</div>
          <PriceTag value={Number(alert.price_limit)} size="md" />
        </div>
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-3">
          <div className="text-[10px] text-[#808080] mb-1">Escalas</div>
          <div className="text-sm">{alert.max_stops === 0 ? 'Direto' : `Ate ${alert.max_stops}`}</div>
        </div>
        <div className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-3">
          <div className="text-[10px] text-[#808080] mb-1">Janela</div>
          <div className="text-xs space-y-0.5">
            {alert.schedules.map((s, i) => (
              <div key={i}>
                <span className="text-[#007acc]">{s.direction === 'outbound' ? 'Ida' : 'Volta'}</span>{' '}
                {DAY_NAMES[s.day_of_week]} {s.time_start}-{s.time_end}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Flights list */}
      <h2 className="text-sm font-semibold mb-3">Voos Encontrados ({sortedFlights.length})</h2>
      {sortedFlights.length === 0 ? (
        <div className="text-sm text-[#808080] bg-[#252526] border border-[#3c3c3c] rounded-lg p-8 text-center">
          Nenhum voo encontrado ainda. O scraping roda diariamente as 3h.
        </div>
      ) : (
        <div className="space-y-2">
          {sortedFlights.map((flight) => {
            const cheapest = flight.prices.length > 0
              ? flight.prices.reduce((a, b) => (Number(a.price) < Number(b.price) ? a : b))
              : null;

            return (
              <div
                key={flight.id}
                className="bg-[#252526] border border-[#3c3c3c] rounded-lg p-3 flex items-center gap-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-mono text-[#007acc]">{flight.origin_iata}</span>
                    <span className="text-[#808080]">→</span>
                    <span className="font-mono text-[#007acc]">{flight.destination_iata}</span>
                    <span className="text-[#808080] text-xs ml-2">{formatDate(flight.departure_date)}</span>
                  </div>
                  <div className="text-xs text-[#808080] mt-1">
                    {flight.departure_time} - {flight.arrival_time} | {flight.airline} | {flight.stops === 0 ? 'Direto' : `${flight.stops} escala(s)`}
                  </div>
                </div>
                <div className="text-right">
                  {cheapest && (
                    <>
                      <PriceTag value={Number(cheapest.price)} size="md" />
                      {cheapest.agency && <div className="text-[10px] text-[#808080]">{cheapest.agency}</div>}
                      {cheapest.booking_url && (
                        <a
                          href={cheapest.booking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[10px] text-[#007acc] hover:underline mt-0.5"
                        >
                          Comprar <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
