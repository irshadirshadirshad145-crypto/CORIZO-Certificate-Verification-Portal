import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { VerificationPage } from './pages/VerificationPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<VerificationPage />} />
        <Route path="/verify" element={<VerificationPage />} />
        <Route path="/verify/:certificateId" element={<VerificationPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
