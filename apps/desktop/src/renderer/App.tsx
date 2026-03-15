import { HashRouter, Routes, Route } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Dashboard } from '@/pages/Dashboard';
import { AlertForm } from '@/pages/AlertForm';
import { AlertDetail } from '@/pages/AlertDetail';
import { DestinationGroups } from '@/pages/DestinationGroups';
import { GroupForm } from '@/pages/GroupForm';
import { SettingsPage } from '@/pages/Settings';

export function App() {
  return (
    <HashRouter>
      <div className="flex flex-col h-screen">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/alerts/new" element={<AlertForm />} />
            <Route path="/alerts/:id" element={<AlertDetail />} />
            <Route path="/alerts/:id/edit" element={<AlertForm />} />
            <Route path="/groups" element={<DestinationGroups />} />
            <Route path="/groups/new" element={<GroupForm />} />
            <Route path="/groups/:id/edit" element={<GroupForm />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}
