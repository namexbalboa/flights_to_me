import { useState, useEffect, useRef } from 'react';
import { airportsApi, type Airport } from '@/api/client';

interface Props {
  selected: Airport[];
  onChange: (airports: Airport[]) => void;
  placeholder?: string;
  filterType?: 'national' | 'international';
}

export function AirportSearch({ selected, onChange, placeholder = 'Buscar aeroporto (IATA ou cidade)...', filterType }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Airport[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      const data = await airportsApi.search(query, filterType);
      setResults(data.filter((a) => !selected.some((s) => s.id === a.id)));
    }, 200);
    return () => clearTimeout(t);
  }, [query, selected, filterType]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <div className="flex flex-wrap gap-1.5 p-2 bg-[#1e1e1e] border border-[#3c3c3c] rounded min-h-[40px]">
        {selected.map((a) => (
          <span
            key={a.id}
            className="flex items-center gap-1 px-2 py-0.5 bg-[#007acc] text-white text-xs rounded"
          >
            {a.iata_code}
            <button
              onClick={() => onChange(selected.filter((s) => s.id !== a.id))}
              className="ml-0.5 hover:text-red-300"
            >
              x
            </button>
          </span>
        ))}
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={selected.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[120px] bg-transparent outline-none text-sm text-[#d4d4d4] placeholder-[#808080]"
        />
      </div>
      {open && results.length > 0 && (
        <div data-testid="airport-dropdown" className="absolute z-50 mt-1 w-full max-h-48 overflow-y-auto bg-[#252526] border border-[#3c3c3c] rounded shadow-lg">
          {results.map((a) => (
            <button
              key={a.id}
              onClick={() => { onChange([...selected, a]); setQuery(''); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[#2a2d2e] transition-colors"
            >
              <span className="font-mono text-[#007acc] font-semibold">{a.iata_code}</span>
              <span className="text-[#d4d4d4]">{a.city}</span>
              <span className="text-[#808080] text-xs ml-auto">{a.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
