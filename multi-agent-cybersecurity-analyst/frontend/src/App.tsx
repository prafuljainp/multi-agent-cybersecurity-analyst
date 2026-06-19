import { useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AiChat } from "./pages/AiChat";
import { IncidentManagement } from "./pages/IncidentManagement";
import { LogExplorer } from "./pages/LogExplorer";
import { Login } from "./pages/Login";
import { OverviewDashboard } from "./pages/OverviewDashboard";
import { SystemSettings } from "./pages/SystemSettings";
import { ThreatIntelligence } from "./pages/ThreatIntelligence";

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(localStorage.getItem("cyber-token")));
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("cyber-token");
    localStorage.removeItem("cyber-user");
    setAuthenticated(false);
    navigate("/login");
  };

  if (!authenticated) {
    return (
      <Routes>
        <Route path="/login" element={<Login onAuthenticated={() => setAuthenticated(true)} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell onLogout={logout} mobileOpen={mobileOpen} onToggleMobile={() => setMobileOpen((value) => !value)} />}>
        <Route path="/" element={<OverviewDashboard />} />
        <Route path="/incidents" element={<IncidentManagement />} />
        <Route path="/threat-intelligence" element={<ThreatIntelligence />} />
        <Route path="/logs" element={<LogExplorer />} />
        <Route path="/chat" element={<AiChat />} />
        <Route path="/settings" element={<SystemSettings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
