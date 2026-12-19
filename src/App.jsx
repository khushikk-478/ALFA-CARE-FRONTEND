import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientProfile from './pages/PatientProfile';
import Doctors from './pages/Doctors';
import Pathology from './pages/Pathology';
import Physiotherapy from './pages/Physiotherapy';
import Panchakarma from './pages/Panchakarma';
import NewBill from './pages/NewBill';
import InvoicesLedger from './pages/InvoicesLedger';
import InvoiceReceiptPage from './pages/InvoiceReceiptPage';
import PaymentHistory from './pages/PaymentHistory';
import OutstandingDues from './pages/OutstandingDues';
import BusinessReports from './pages/BusinessReports';
import ReportsHub from './pages/ReportsHub';
import Masters from './pages/Masters';
import PaymentModesMaster from './pages/PaymentModesMaster';
import Settings from './pages/Settings';
import CommandPaletteModal from './components/modals/CommandPaletteModal';
import ShortcutsModal from './components/modals/ShortcutsModal';
import PatientModal from './components/modals/PatientModal';
import DoctorModal from './components/modals/DoctorModal';
import ReceivePaymentModal from './components/modals/ReceivePaymentModal';
import ReceiptPreviewModal from './components/modals/ReceiptPreviewModal';
import DeleteConfirmationModal from './components/common/DeleteConfirmationModal';
import DeleteAllConfirmationModal from './components/common/DeleteAllConfirmationModal';

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-muted-foreground gap-3">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
      <p className="text-xs font-semibold">Verifying ALFA Care session...</p>
    </div>
  );
}

function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <AuthLoadingScreen />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <AuthLoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function ProtectedShell() {
  return (
    <ProtectedRoute>
      <AppProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/patients/:patientId" element={<PatientProfile />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/pathology/tests" element={<Pathology initialTab="tests" />} />
            <Route path="/pathology/packages" element={<Pathology initialTab="packages" />} />
            <Route path="/pathology/orders" element={<Pathology initialTab="orders" />} />
            <Route path="/physiotherapy/therapies" element={<Physiotherapy initialTab="therapies" />} />
            <Route path="/physiotherapy/packages" element={<Physiotherapy initialTab="packages" />} />
            <Route path="/physiotherapy/sessions" element={<Physiotherapy initialTab="sessions" />} />
            <Route path="/panchakarma/sessions" element={<Panchakarma initialTab="sessions" />} />
            <Route path="/panchakarma/packages" element={<Panchakarma initialTab="packages" />} />
            <Route path="/panchakarma/master" element={<Panchakarma initialTab="master" />} />
            <Route path="/billing/new" element={<NewBill />} />
            <Route path="/billing/invoices" element={<InvoicesLedger />} />
            <Route path="/billing/invoices/:invoiceId/receipt" element={<InvoiceReceiptPage />} />
            <Route path="/billing/payments" element={<PaymentHistory />} />
            <Route path="/billing/outstanding" element={<OutstandingDues />} />
            <Route path="/reports" element={<ReportsHub />} />
            <Route path="/reports/:reportKey" element={<BusinessReports />} />
            <Route path="/masters" element={<Masters />} />
            <Route path="/masters/payment-modes" element={<PaymentModesMaster />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/:section" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>

        <CommandPaletteModal />
        <ShortcutsModal />
        <PatientModal />
        <DoctorModal />
        <ReceivePaymentModal />
        <ReceiptPreviewModal />
        <DeleteConfirmationModal />
        <DeleteAllConfirmationModal />
      </AppProvider>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route path="/*" element={<ProtectedShell />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
