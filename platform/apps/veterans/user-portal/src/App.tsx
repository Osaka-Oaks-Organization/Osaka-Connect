import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { ClaimsPage } from '@/pages/ClaimsPage';
import { BenefitsPage } from '@/pages/BenefitsPage';
import { FormsPage } from '@/pages/FormsPage';
import { FacilitiesPage } from '@/pages/FacilitiesPage';
import { ServiceHistoryPage } from '@/pages/ServiceHistoryPage';
import { TrackPage } from '@/pages/TrackPage';
import { ProfilePage } from '@/pages/ProfilePage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="claims" element={<ClaimsPage />} />
          <Route path="benefits" element={<BenefitsPage />} />
          <Route path="forms" element={<FormsPage />} />
          <Route path="facilities" element={<FacilitiesPage />} />
          <Route path="service-history" element={<ServiceHistoryPage />} />
          <Route path="track" element={<TrackPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
