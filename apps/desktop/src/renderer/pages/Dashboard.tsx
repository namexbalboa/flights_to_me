import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import { alertsApi, type Alert } from '@/api/client';
import { AlertCard } from '@/components/alerts/AlertCard';

export function Dashboard() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const data = await alertsApi.list();
      setAlerts(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Erro ao conectar na API');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold">Alertas de Passagens</h1>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="p-1.5 text-[#808080] hover:text-[#007acc] transition-colors disabled:opacity-50"
            title="Atualizar"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
        <Link
          to="/alerts/new"
          className="flex items-center gap-1.5 px-4 py-2 bg-[#007acc] text-white text-sm rounded hover:bg-[#1a8ad4] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Alerta
        </Link>
      </div>

      {loading ? (
        <div className="text-[#808080] text-sm">Carregando...</div>
      ) : error ? (
        <div className="text-center py-16 text-[#f44747]">
          <p className="text-sm mb-1">Falha ao conectar na API</p>
          <p className="text-xs text-[#808080]">{error}</p>
          <p className="text-xs text-[#808080] mt-2">Verifique se a API esta rodando</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-16 text-[#808080]">
          <p className="text-sm mb-2">Nenhum alerta criado ainda.</p>
          <Link to="/alerts/new" className="text-[#007acc] text-sm hover:underline">
            Criar primeiro alerta
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {alerts.map((alert) => (
            <AlertCard key={alert.id} alert={alert} />
          ))}
        </div>
      )}
    </div>
  );
}
