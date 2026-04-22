import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import RoleProtectedRoute from "@/components/RoleProtectedRoute";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Categories from "./pages/Categories";
import Purchases from "./pages/Purchases";
import Suppliers from "./pages/Suppliers";
import Sales from "./pages/Sales";
import Returns from "./pages/Returns";
import Expenses from "./pages/Expenses";
import Customers from "./pages/Customers";
import Guarantors from "./pages/Guarantors";
import Reports from "./pages/Reports";
import ReportDetails from "./pages/ReportDetails";
import Users from "./pages/Users";
import NeighborAccounts from "./pages/NeighborAccounts";
import Settings from "./pages/Settings";
import HREmployees from "./pages/HREmployees";
import HRAttendance from "./pages/HRAttendance";
import HRPayroll from "./pages/HRPayroll";
import CCTVMonitoring from "./pages/CCTVMonitoring";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Landing from "./pages/Landing";
import SuperAdminPINGate from "./pages/SuperAdminPINGate";
import SuperAdminLogin from "./pages/SuperAdminLogin";
import SuperAdminSignup from "./pages/SuperAdminSignup";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import OrgSignup from "./pages/OrgSignup";
import OrgAdminDashboard from "./pages/OrgAdminDashboard";
import LandingPageCMS from "./pages/LandingPageCMS";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/landing" element={<Landing />} />
            <Route path="/login" element={<Login />} />
           
            
            {/* Super Admin routes */}
            <Route path="/super-admin/pin" element={<SuperAdminPINGate />} />
            <Route path="/super-admin/login" element={<SuperAdminLogin />} />
            <Route path="/super-admin/signup" element={<SuperAdminSignup />} />
            <Route path="/super-admin/dashboard" element={<SuperAdminDashboard />} />
            <Route path="/super-admin/cms" element={<LandingPageCMS />} />
            
            {/* Organization routes */}
            <Route path="/org-signup" element={<OrgSignup />} />
            <Route path="/org-admin" element={<ProtectedRoute><OrgAdminDashboard /></ProtectedRoute>} />
            
            {/* Protected routes */}
            <Route element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/inventory" element={<RoleProtectedRoute><Inventory /></RoleProtectedRoute>} />
              <Route path="/categories" element={<RoleProtectedRoute><Categories /></RoleProtectedRoute>} />
              <Route path="/purchases" element={<RoleProtectedRoute><Purchases /></RoleProtectedRoute>} />
              <Route path="/suppliers" element={<RoleProtectedRoute><Suppliers /></RoleProtectedRoute>} />
              <Route path="/sales" element={<RoleProtectedRoute><Sales /></RoleProtectedRoute>} />
              <Route path="/returns" element={<RoleProtectedRoute><Returns /></RoleProtectedRoute>} />
              <Route path="/expenses" element={<RoleProtectedRoute><Expenses /></RoleProtectedRoute>} />
              <Route path="/customers" element={<RoleProtectedRoute><Customers /></RoleProtectedRoute>} />
              <Route path="/guarantors" element={<RoleProtectedRoute><Guarantors /></RoleProtectedRoute>} />
              <Route path="/accounts" element={<RoleProtectedRoute><NeighborAccounts /></RoleProtectedRoute>} />
              <Route path="/users" element={<RoleProtectedRoute><Users /></RoleProtectedRoute>} />
              <Route path="/reports" element={<RoleProtectedRoute><Reports /></RoleProtectedRoute>} />
              <Route path="/reports/details" element={<RoleProtectedRoute><ReportDetails /></RoleProtectedRoute>} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/hr/employees" element={<RoleProtectedRoute><HREmployees /></RoleProtectedRoute>} />
              <Route path="/hr/attendance" element={<RoleProtectedRoute><HRAttendance /></RoleProtectedRoute>} />
              <Route path="/hr/payroll" element={<RoleProtectedRoute><HRPayroll /></RoleProtectedRoute>} />
              <Route path="/cctv" element={<RoleProtectedRoute><CCTVMonitoring /></RoleProtectedRoute>} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
