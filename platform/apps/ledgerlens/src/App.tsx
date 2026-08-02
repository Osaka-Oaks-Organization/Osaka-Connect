import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { TransactionsPage } from './pages/TransactionsPage';
import { Accounts, NotFound, Reports, Settings } from './pages/Sections';

const router = createBrowserRouter([{
    path: '/', element: <Layout />, errorElement: <NotFound />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'transactions', element: <TransactionsPage /> },
      { path: 'accounts', element: <Accounts /> },
      { path: 'reports', element: <Reports /> },
      { path: 'settings', element: <Settings /> },
      { path: '*', element: <NotFound /> },
    ],
  }]);

export default function App() {
  return <RouterProvider router={router} />;
}
