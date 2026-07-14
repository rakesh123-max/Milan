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
import SystemSettings from './components/SystemSettings';
import MonetizationDashboard from './components/MonetizationDashboard';

// Communications Module
import CommunicationsLayout from './components/Communications/CommunicationsLayout';
import CommunicationsDashboard from './components/Communications/CommunicationsDashboard';
import CampaignList from './components/Communications/Campaigns/CampaignList';
import TemplateList from './components/Communications/Templates/TemplateList';
import AudienceManager from './components/Communications/Audience/AudienceManager';
import CampaignAnalytics from './components/Communications/Analytics/CampaignAnalytics';
import CommunicationsSettings from './components/Communications/Settings';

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
          
          <Route path="communications" element={<CommunicationsLayout />}>
             <Route index element={<CommunicationsDashboard />} />
             <Route path="campaigns" element={<CampaignList />} />
             <Route path="templates" element={<TemplateList />} />
             <Route path="audience" element={<AudienceManager />} />
             <Route path="analytics" element={<CampaignAnalytics />} />
             <Route path="settings" element={<CommunicationsSettings />} />
          </Route>
          
          <Route path="feedback" element={<FeedbackManagement />} />
          <Route path="deletions" element={<DeletionRequests />} />
          <Route path="monetization" element={<MonetizationDashboard />} />
          <Route path="settings" element={<SystemSettings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
