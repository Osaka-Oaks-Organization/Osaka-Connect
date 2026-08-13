import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="claims"
            element={
              <PlaceholderPage
                title="Claims"
                description="Track disability and benefit claims status."
              />
            }
          />
          <Route
            path="benefits"
            element={
              <PlaceholderPage
                title="Benefits"
                description="View compensation, education, and health benefits."
              />
            }
          />
          <Route
            path="forms"
            element={<PlaceholderPage title="VA Forms" description="Browse and start VA forms." />}
          />
          <Route
            path="facilities"
            element={
              <PlaceholderPage
                title="Facilities"
                description="Find VA medical centers and clinics."
              />
            }
          />
          <Route
            path="service-history"
            element={
              <PlaceholderPage
                title="Service history"
                description="Review service periods and records."
              />
            }
          />
          <Route
            path="track"
            element={
              <PlaceholderPage
                title="Track shipment"
                description="Follow prosthetic and supply shipments."
              />
            }
          />
          <Route
            path="profile"
            element={
              <PlaceholderPage
                title="Profile"
                description="Manage contact preferences and profile."
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
