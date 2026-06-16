import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAdminStore } from './store';

import Login from './components/Login';
import Layout from './components/Layout';
import Overview from './components/Overview';
import VerificationQueue from './components/VerificationQueue';
import UserManagement from './components/UserManagement';
import FeedbackManagement from './components/FeedbackManagement';
import DeletionRequests from './components/DeletionRequests';
import StoreManagement from './components/StoreManagement';
import SystemSettings from './components/SystemSettings';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAdminStore();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const { initialize } = useAdminStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Overview />} />
          <Route path="queue" element={<VerificationQueue />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="feedback" element={<FeedbackManagement />} />
          <Route path="deletions" element={<DeletionRequests />} />
          <Route path="store" element={<StoreManagement />} />
          <Route path="settings" element={<SystemSettings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
