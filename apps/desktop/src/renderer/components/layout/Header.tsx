import { Link, useLocation } from 'react-router-dom';
import { Plane, LayoutDashboard, FolderHeart, Settings } from 'lucide-react';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/groups', label: 'Grupos', icon: FolderHeart },
  { to: '/settings', label: 'Config', icon: Settings },
];

export function Header() {
  const location = useLocation();

  return (
    <header className="flex items-center gap-6 px-6 h-12 bg-[#252526] border-b border-[#3c3c3c] shrink-0">
      <div className="flex items-center gap-2 mr-4">
        <Plane className="w-5 h-5 text-[#007acc]" />
        <span className="font-semibold text-sm text-[#d4d4d4]">Flights To Me</span>
      </div>

      <nav className="flex gap-1">
        {NAV.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#007acc] text-white'
                  : 'text-[#808080] hover:text-[#d4d4d4] hover:bg-[#2a2d2e]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
