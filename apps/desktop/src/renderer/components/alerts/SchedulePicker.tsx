import { DAY_NAMES } from '@/lib/utils';
import type { AlertSchedule } from '@/api/client';

interface Props {
  schedules: AlertSchedule[];
  onChange: (schedules: AlertSchedule[]) => void;
}

const DEFAULT_OUTBOUND: AlertSchedule[] = [
  { direction: 'outbound', day_of_week: 5, time_start: '18:00', time_end: '23:59' },
  { direction: 'outbound', day_of_week: 6, time_start: '00:00', time_end: '09:00' },
];

const DEFAULT_RETURN: AlertSchedule[] = [
  { direction: 'return', day_of_week: 0, time_start: '18:00', time_end: '23:59' },
  { direction: 'return', day_of_week: 1, time_start: '00:00', time_end: '10:00' },
];

export function SchedulePicker({ schedules, onChange }: Props) {
  const outbound = schedules.filter((s) => s.direction === 'outbound');
  const returnS = schedules.filter((s) => s.direction === 'return');

  const loadTemplate = () => {
    onChange([...DEFAULT_OUTBOUND, ...DEFAULT_RETURN]);
  };

  const toggleDay = (direction: 'outbound' | 'return', day: number) => {
    const others = schedules.filter((s) => !(s.direction === direction && s.day_of_week === day));
    const existing = schedules.find((s) => s.direction === direction && s.day_of_week === day);
    if (existing) {
      onChange(others);
    } else {
      onChange([...others, { direction, day_of_week: day, time_start: '00:00', time_end: '23:59' }]);
    }
  };

  const updateTime = (direction: 'outbound' | 'return', day: number, field: 'time_start' | 'time_end', value: string) => {
    onChange(
      schedules.map((s) =>
        s.direction === direction && s.day_of_week === day ? { ...s, [field]: value } : s,
      ),
    );
  };

  const renderSection = (direction: 'outbound' | 'return', label: string, items: AlertSchedule[]) => (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold text-[#007acc] uppercase tracking-wider">{label}</h4>
      <div className="flex gap-1">
        {DAY_NAMES.map((name, i) => {
          const active = items.some((s) => s.day_of_week === i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggleDay(direction, i)}
              className={`w-10 h-8 text-xs rounded font-medium transition-colors ${
                active ? 'bg-[#007acc] text-white' : 'bg-[#1e1e1e] text-[#808080] border border-[#3c3c3c] hover:border-[#007acc]'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>
      {items.length > 0 && (
        <div className="space-y-1 ml-1">
          {items.map((s) => (
            <div key={s.day_of_week} className="flex items-center gap-2 text-xs">
              <span className="w-8 text-[#808080]">{DAY_NAMES[s.day_of_week]}</span>
              <input
                type="time"
                value={s.time_start}
                onChange={(e) => updateTime(direction, s.day_of_week, 'time_start', e.target.value)}
                className="bg-[#1e1e1e] border border-[#3c3c3c] rounded px-2 py-1 text-[#d4d4d4] outline-none focus:border-[#007acc]"
              />
              <span className="text-[#808080]">ate</span>
              <input
                type="time"
                value={s.time_end}
                onChange={(e) => updateTime(direction, s.day_of_week, 'time_end', e.target.value)}
                className="bg-[#1e1e1e] border border-[#3c3c3c] rounded px-2 py-1 text-[#d4d4d4] outline-none focus:border-[#007acc]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-[#d4d4d4]">Janela de Horarios</h3>
        <button
          type="button"
          onClick={loadTemplate}
          className="text-xs text-[#007acc] hover:text-[#1a8ad4] transition-colors"
        >
          Carregar template padrao
        </button>
      </div>
      {renderSection('outbound', 'Ida', outbound)}
      {renderSection('return', 'Volta', returnS)}
    </div>
  );
}
