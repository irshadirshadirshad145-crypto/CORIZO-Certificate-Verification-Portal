import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { VerificationPage } from './pages/VerificationPage';
import { AdminPortalPage } from './pages/AdminPortalPage';

export default function App() {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<VerificationPage />} />
          <Route path="/verify" element={<VerificationPage />} />
          <Route path="/verify/:certificateId" element={<VerificationPage />} />
          <Route path="/admin" element={<AdminPortalPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AdminAuthProvider>
  );
}
