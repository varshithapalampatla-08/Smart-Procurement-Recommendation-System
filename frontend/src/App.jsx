import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  History,
  Cpu,
  ShieldAlert,
  BrainCircuit,
  FileSpreadsheet,
  Sun,
  Moon,
  Plus,
  Edit3,
  Trash2,
  Download,
  AlertTriangle,
  CheckCircle,
  XCircle,
  HelpCircle,
  Menu,
  ChevronRight,
  TrendingUp,
  Search,
  Filter,
  DollarSign,
  Clock,
  Award,
  Bell,
  Server,
  Database
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  LineChart,
  Line,
  Cell
} from 'recharts';
const API_BASE = 'http://localhost:5001/sap/opu/odata/sap/ZPROCUREMENT_SRV';

export default function App() {
  const [darkTheme, setDarkTheme] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Auth state loaded from localStorage
  const getStoredSession = () => {
    try {
      const stored = localStorage.getItem('sap_session');
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  };

  const initialSession = getStoredSession();
  const [isAuthenticated, setIsAuthenticated] = useState(!!initialSession);
  const [currentUser, setCurrentUser] = useState(initialSession);
  const [activeRole, setActiveRole] = useState(initialSession ? initialSession.role : 'Procurement Manager');
  const [activeUserId, setActiveUserId] = useState(initialSession ? initialSession.userId : 'usr_mgr');
  
  // Data States
  const [vendors, setVendors] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [risks, setRisks] = useState([]);
  const [insights, setInsights] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  
  // Loading & error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);

  // Transaction Security Verification Modal State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authAction, setAuthAction] = useState(null);
  const [authTitle, setAuthTitle] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Helper to intercept a transaction and prompt for password verification
  const executeSecureTransaction = (title, actionCallback) => {
    setAuthTitle(title);
    setAuthAction(() => actionCallback);
    setAuthPassword('');
    setAuthError('');
    setShowAuthModal(true);
  };

  // Common Headers for API Request with simulated auth headers
  const getHeaders = () => ({
    'Content-Type': 'application/json',
    'x-user-role': activeRole,
    'x-user-id': activeUserId
  });

  // Handle Toast Notifications
  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Fetch All Core Data from SAP ABAP Backend
  const fetchData = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const headers = getHeaders();
      
      if (activeRole === 'Vendor Administrator') {
        const vRes = await fetch(`${API_BASE}/vendors`, { headers });
        const aRes = await fetch(`${API_BASE}/alerts`, { headers });
        if (vRes.ok) setVendors(await vRes.json());
        if (aRes.ok) setAlerts(await aRes.json());
        setActiveTab('vendors'); // Force to vendors view
      } else {
        const [vRes, mRes, pRes, aRes, anRes, rRes, iRes] = await Promise.all([
          fetch(`${API_BASE}/vendors`, { headers }),
          fetch(`${API_BASE}/materials`, { headers }),
          fetch(`${API_BASE}/purchases`, { headers }),
          fetch(`${API_BASE}/alerts`, { headers }),
          fetch(`${API_BASE}/analytics`, { headers }),
          fetch(`${API_BASE}/risks`, { headers }),
          fetch(`${API_BASE}/insights`, { headers })
        ]);

        if (vRes.ok) setVendors(await vRes.json());
        if (mRes.ok) setMaterials(await mRes.json());
        if (pRes.ok) setPurchases(await pRes.json());
        if (aRes.ok) setAlerts(await aRes.json());
        if (anRes.ok) setAnalytics(await anRes.json());
        if (rRes.ok) setRisks(await rRes.json());
        if (iRes.ok) setInsights(await iRes.json());

        if (activeRole === 'Procurement Manager') {
          const auRes = await fetch(`${API_BASE}/audit-logs`, { headers });
          if (auRes.ok) setAuditLogs(await auRes.json());
        }
      }
    } catch (err) {
      console.error("Data Fetch Error:", err);
      setError("Failed to communicate with SAP ABAP OData Services. Verify the backend server is running on http://localhost:5001.");
    } finally {
      setLoading(false);
    }
  };

  // Trigger data reload on login / role switch
  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated, activeRole]);

  // Toggle Dark Mode
  const toggleTheme = () => {
    setDarkTheme(!darkTheme);
    if (!darkTheme) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  };

  // SAP Logon Function
  const handleLogon = async (client, username, password, language) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client, username, password, language })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem('sap_session', JSON.stringify(data.user));
        setCurrentUser(data.user);
        setActiveRole(data.user.role);
        setActiveUserId(data.user.userId);
        setIsAuthenticated(true);
        showToast(`Logon successful. Welcome back, ${data.user.name}`);
        return { success: true };
      } else {
        return { success: false, error: data.message || 'Logon rejected.' };
      }
    } catch (err) {
      return { success: false, error: 'Connection to SAP ABAP Gateway failed.' };
    } finally {
      setLoading(false);
    }
  };

  // SAP Sign-off Function
  const handleLogoff = () => {
    localStorage.removeItem('sap_session');
    setCurrentUser(null);
    setIsAuthenticated(false);
    showToast('Logged off successfully from SAP NetWeaver.');
  };

  // Handle switching roles (profile switch inside active session)
  const handleRoleChange = async (e) => {
    const roleName = e.target.value;
    let uId = 'usr_mgr';
    if (roleName === 'Procurement Executive') uId = 'usr_exec';
    if (roleName === 'Vendor Administrator') uId = 'usr_adm';

    try {
      const res = await fetch(`${API_BASE}/auth/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: roleName, userId: uId })
      });

      if (res.ok) {
        const data = await res.json();
        const updatedUser = { ...currentUser, role: roleName, userId: uId, name: data.user.name };
        localStorage.setItem('sap_session', JSON.stringify(updatedUser));
        setCurrentUser(updatedUser);
        setActiveRole(roleName);
        setActiveUserId(uId);
        showToast(`Switched user role context to ${roleName}`);
      }
    } catch (err) {
      showToast('Failed to switch role session context', 'error');
    }
  };

  if (!isAuthenticated) {
    return (
      <LogonPortal 
        handleLogon={handleLogon} 
        darkTheme={darkTheme} 
        toggleTheme={toggleTheme} 
        notification={notification} 
      />
    );
  }

  return (
    <div className={`sap-app-container-wrapper`}>
      {/* Premium Header */}
      <header className="sap-shellbar">
        <div className="sap-shellbar-left">
          <button className="sap-icon-button" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} aria-label="Toggle Navigation">
            <Menu size={20} />
          </button>
          <div className="sap-shellbar-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 22, height: 22 }}>
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            <span>Procurement Portal</span>
          </div>
        </div>

        <div className="sap-shellbar-right">
          {/* Notifications Indicator */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <button className="sap-icon-button" onClick={() => {
              if (activeRole !== 'Vendor Administrator') setActiveTab('risks');
              else showToast('Restricted module access');
            }}>
              <Bell size={18} />
              {alerts.filter(a => !a.resolved).length > 0 && (
                <span style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: 'var(--sap-error-text)'
                }}></span>
              )}
            </button>
          </div>

          {/* User profile details and Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: '1.2' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'white' }}>{currentUser?.name || activeRole}</span>
              <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)' }}>{activeRole}</span>
            </div>

            <button className="sap-button sap-button-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem', border: '1px solid rgba(255,255,255,0.2)', color: 'white', backgroundColor: 'rgba(255,255,255,0.08)' }} onClick={handleLogoff}>
              Sign Out
            </button>
          </div>

          {/* Theme switcher */}
          <button className="sap-icon-button" onClick={toggleTheme} aria-label="Switch Theme">
            {darkTheme ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* Main Body Layout */}
      <div className="sap-app-container">
        
        {/* Navigation Sidebar */}
        <aside className={`sap-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
          <div className="sap-sidebar-menu">
            {activeRole !== 'Vendor Administrator' && (
              <>
                <a className={`sap-sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
                  <LayoutDashboard size={18} />
                  <span>Dashboard Overview</span>
                </a>
                <a className={`sap-sidebar-item ${activeTab === 'recommendation' ? 'active' : ''}`} onClick={() => setActiveTab('recommendation')}>
                  <Cpu size={18} />
                  <span>Smart Recommendation</span>
                </a>
              </>
            )}

            <a className={`sap-sidebar-item ${activeTab === 'vendors' ? 'active' : ''}`} onClick={() => setActiveTab('vendors')}>
              <Users size={18} />
              <span>Vendor Registry</span>
            </a>

            {activeRole !== 'Vendor Administrator' && (
              <>
                <a className={`sap-sidebar-item ${activeTab === 'materials' ? 'active' : ''}`} onClick={() => setActiveTab('materials')}>
                  <Package size={18} />
                  <span>Material Directory</span>
                </a>
                <a className={`sap-sidebar-item ${activeTab === 'purchases' ? 'active' : ''}`} onClick={() => setActiveTab('purchases')}>
                  <History size={18} />
                  <span>Purchase Ledger</span>
                </a>
                <a className={`sap-sidebar-item ${activeTab === 'risks' ? 'active' : ''}`} onClick={() => setActiveTab('risks')}>
                  <ShieldAlert size={18} />
                  <span>Risk Cockpit</span>
                </a>
                <a className={`sap-sidebar-item ${activeTab === 'insights' ? 'active' : ''}`} onClick={() => setActiveTab('insights')}>
                  <BrainCircuit size={18} />
                  <span>AI Insights Hub</span>
                </a>
              </>
            )}

             {activeRole === 'Procurement Manager' && (
              <a className={`sap-sidebar-item ${activeTab === 'audits' ? 'active' : ''}`} onClick={() => setActiveTab('audits')}>
                <FileSpreadsheet size={18} />
                <span>Audit & Reporting</span>
              </a>
            )}

          </div>

          <div className="sap-sidebar-footer">
            <button className="sap-sidebar-collapse-btn" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
              {sidebarCollapsed ? <ChevronRight size={16} /> : <span>Collapse Menu</span>}
            </button>
          </div>
        </aside>

        {/* Dynamic Workspace Container */}
        <main className="sap-content-area">
          {/* Global Alert Notification Banner */}
          {notification && (
            <div className={`sap-alert-banner ${notification.type === 'error' ? 'high' : ''}`} style={{ position: 'fixed', top: 60, right: 24, zIndex: 1000, width: 'auto', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {notification.type === 'error' ? <XCircle size={16} /> : <CheckCircle size={16} />}
                <span>{notification.message}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="sap-alert-banner high" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={18} />
                <span>{error}</span>
              </div>
              <button className="sap-button sap-button-secondary" onClick={fetchData}>Try Reconnecting</button>
            </div>
          )}

          {/* Active Tab View Injection */}
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60%', gap: 16 }}>
              <div className="sap-matrix-score" style={{ animation: 'spin 1.5s linear infinite' }}>↻</div>
              <p style={{ color: 'var(--sap-text-secondary)', fontSize: '0.9rem' }}>Loading Enterprise Datasets...</p>
              <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && activeRole !== 'Vendor Administrator' && (
                <DashboardView 
                  analytics={analytics} 
                  vendors={vendors} 
                  materials={materials} 
                  purchases={purchases} 
                  alerts={alerts}
                  darkTheme={darkTheme}
                />
              )}
              {activeTab === 'recommendation' && activeRole !== 'Vendor Administrator' && (
                <RecommendationView 
                  materials={materials} 
                  vendors={vendors}
                  getHeaders={getHeaders}
                  showToast={showToast}
                  executeSecureTransaction={executeSecureTransaction}
                />
              )}
              {activeTab === 'vendors' && (
                <VendorView 
                  vendors={vendors} 
                  activeRole={activeRole}
                  getHeaders={getHeaders}
                  fetchData={fetchData}
                  showToast={showToast}
                  executeSecureTransaction={executeSecureTransaction}
                />
              )}
              {activeTab === 'materials' && activeRole !== 'Vendor Administrator' && (
                <MaterialView 
                  materials={materials} 
                  activeRole={activeRole}
                  getHeaders={getHeaders}
                  fetchData={fetchData}
                  showToast={showToast}
                  executeSecureTransaction={executeSecureTransaction}
                />
              )}
              {activeTab === 'purchases' && activeRole !== 'Vendor Administrator' && (
                <PurchaseView 
                  purchases={purchases} 
                  vendors={vendors} 
                  materials={materials}
                  activeRole={activeRole}
                  getHeaders={getHeaders}
                  fetchData={fetchData}
                  showToast={showToast}
                  executeSecureTransaction={executeSecureTransaction}
                />
              )}
              {activeTab === 'risks' && activeRole !== 'Vendor Administrator' && (
                <RiskView 
                  risks={risks} 
                  alerts={alerts}
                  activeRole={activeRole}
                  getHeaders={getHeaders}
                  fetchData={fetchData}
                  showToast={showToast}
                  executeSecureTransaction={executeSecureTransaction}
                />
              )}
              {activeTab === 'insights' && activeRole !== 'Vendor Administrator' && (
                <InsightsView 
                  insights={insights} 
                />
              )}
              {activeTab === 'audits' && activeRole === 'Procurement Manager' && (
                <AuditView 
                  auditLogs={auditLogs} 
                  purchases={purchases}
                  vendors={vendors}
                  materials={materials}
                  showToast={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Transaction Re-Authentication Security Modal */}
      {showAuthModal && (
        <div className="sap-modal-overlay" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999 }}>
          <div className="sap-card" style={{ width: 400, padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -10px rgba(0,0,0,0.1)', border: '1px solid var(--sap-border)', borderRadius: 12, backgroundColor: 'var(--sap-card-bg)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <ShieldAlert size={24} style={{ color: 'var(--sap-error-text)' }} />
              <strong style={{ fontSize: '1.1rem', color: 'var(--sap-text)' }}>Security Authorization Required</strong>
            </div>
            
            <p style={{ fontSize: '0.85rem', color: 'var(--sap-text-secondary)', marginBottom: 20 }}>
              You are performing a modifying transaction: <strong style={{ color: 'var(--sap-text)' }}>{authTitle}</strong>.<br />
              Please enter your password to authorize this action.
            </p>

            {authError && (
              <div className="sap-logon-error-banner" style={{ marginBottom: 16, padding: '8px 12px', fontSize: '0.75rem' }}>
                {authError}
              </div>
            )}

            <form onSubmit={async (e) => {
              e.preventDefault();
              setAuthError('');
              if (authPassword === 'password123') {
                setShowAuthModal(false);
                if (authAction) {
                  await authAction();
                }
              } else {
                setAuthError('Authorization Failed: Invalid password.');
              }
            }}>
              <div className="sap-form-group" style={{ marginBottom: 20 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--sap-text)' }}>Confirm Password</label>
                <input 
                  type="password" 
                  className="sap-input" 
                  placeholder="••••••••"
                  value={authPassword} 
                  onChange={(e) => setAuthPassword(e.target.value)} 
                  required 
                  autoFocus 
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="sap-button sap-button-secondary" style={{ height: 36, padding: '0 16px', fontSize: '0.85rem' }} onClick={() => setShowAuthModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="sap-button sap-logon-submit-btn" style={{ height: 36, padding: '0 16px', fontSize: '0.85rem' }}>
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 1. DASHBOARD VIEW COMPONENT
// ----------------------------------------------------
function DashboardView({ analytics, vendors, materials, purchases, alerts, darkTheme }) {
  if (!analytics) return <p>No dashboard metrics loaded.</p>;
  
  const kpi = analytics.kpis;
  const gridColor = darkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
  const labelColor = darkTheme ? '#94a3b8' : '#6a6d70';

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Procurement Command Center</h1>
          <p>Real-time analytics, cost optimization indicators, and risk tracking thresholds.</p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="sap-kpi-grid">
        <div className="sap-kpi-card">
          <div>
            <span className="sap-kpi-title">Procurement Volume</span>
            <div className="sap-kpi-value-group">
              <span className="sap-kpi-value">${kpi.procurementVolume.toLocaleString()}</span>
            </div>
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--sap-success-text)' }}>💵 Cumulative Spend</span>
        </div>

        <div className="sap-kpi-card">
          <div>
            <span className="sap-kpi-title">Vendor Network</span>
            <div className="sap-kpi-value-group">
              <span className="sap-kpi-value">{kpi.activeVendors} <span style={{ fontSize: '0.9rem', color: 'var(--sap-text-secondary)', fontWeight: 400 }}>/ {kpi.totalVendors}</span></span>
            </div>
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--sap-text-secondary)' }}>Active vs Total Onboarded</span>
        </div>

        <div className="sap-kpi-card">
          <div>
            <span className="sap-kpi-title">Material Catalog</span>
            <div className="sap-kpi-value-group">
              <span className="sap-kpi-value">{kpi.totalMaterials}</span>
            </div>
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--sap-text-secondary)' }}>Registered SKUs</span>
        </div>

        <div className="sap-kpi-card">
          <div>
            <span className="sap-kpi-title">Average SLA Rating</span>
            <div className="sap-kpi-value-group">
              <span className="sap-kpi-value">{kpi.averageVendorScore}%</span>
            </div>
          </div>
          <span style={{ fontSize: '0.7rem', color: 'var(--sap-success-text)' }}>Quality & Delivery Index</span>
        </div>

        <div className="sap-kpi-card" style={{ borderLeft: '4px solid var(--sap-error-text)' }}>
          <div>
            <span className="sap-kpi-title">Elevated Risk Profiles</span>
            <div className="sap-kpi-value-group">
              <span className="sap-kpi-value" style={{ color: kpi.highRiskVendors > 0 ? 'var(--sap-error-text)' : 'inherit' }}>
                {kpi.highRiskVendors}
              </span>
            </div>
          </div>
          <span style={{ fontSize: '0.7rem', color: kpi.highRiskVendors > 0 ? 'var(--sap-error-text)' : 'var(--sap-success-text)' }}>
            {kpi.highRiskVendors > 0 ? 'Action Required: Red Alerts' : 'All vendors stable'}
          </span>
        </div>
      </div>

      {/* Spend and Cost Savings Analytics */}
      <div className="sap-grid-2">
        <div className="sap-card">
          <div className="sap-card-header">
            <div>
              <span className="sap-card-title">Procurement Spend by Vendor</span>
              <span className="sap-card-subtitle">Aggregated order values across current fiscal cycle.</span>
            </div>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--sap-primary)' }}>
              Total: ${kpi.procurementVolume.toLocaleString()}
            </span>
          </div>
          <div className="sap-card-content" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.spendByVendor} layout="vertical" margin={{ left: 10, right: 30, top: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={true} vertical={false} />
                <XAxis type="number" stroke={labelColor} tickFormatter={(val) => `$${val/1000}k`} />
                <YAxis dataKey="name" type="category" stroke={labelColor} width={130} style={{ fontSize: '0.75rem' }} />
                <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, 'Total Spend']} contentStyle={{ backgroundColor: 'var(--sap-card-bg)', borderColor: 'var(--sap-card-border)', color: 'var(--sap-text)' }} />
                <Bar dataKey="spend" fill="var(--sap-primary)" radius={[0, 4, 4, 0]}>
                  {analytics.spendByVendor.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#1e3a8a' : index === 1 ? '#0a6ed1' : '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sap-card">
          <div className="sap-card-header">
            <div>
              <span className="sap-card-title">SLA Speed Benchmarks</span>
              <span className="sap-card-subtitle">Average delivery speed in days (lower is faster).</span>
            </div>
            <Clock size={16} className="sap-text-secondary" />
          </div>
          <div className="sap-card-content" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.deliveryTimeByVendor} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" stroke={labelColor} tickLine={false} style={{ fontSize: '0.75rem' }} />
                <YAxis stroke={labelColor} label={{ value: 'Days', angle: -90, position: 'insideLeft', fill: labelColor }} />
                <Tooltip formatter={(value) => [`${value} Days`, 'Average Delivery']} contentStyle={{ backgroundColor: 'var(--sap-card-bg)', borderColor: 'var(--sap-card-border)', color: 'var(--sap-text)' }} />
                <Bar dataKey="deliveryTime" fill="#e78c07" radius={[4, 4, 0, 0]}>
                  {analytics.deliveryTimeByVendor.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.deliveryTime > 8 ? '#ef4444' : entry.deliveryTime > 5 ? '#f59e0b' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="sap-grid-2">
        <div className="sap-card">
          <div className="sap-card-header">
            <div>
              <span className="sap-card-title">Vendor Quality Performance Trend</span>
              <span className="sap-card-subtitle">Monthly rolling quality evaluations (Scale 1 to 5).</span>
            </div>
            <Award size={16} className="sap-text-secondary" />
          </div>
          <div className="sap-card-content" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.qualityTrends} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="month" stroke={labelColor} style={{ fontSize: '0.75rem' }} />
                <YAxis domain={[1, 5]} ticks={[1,2,3,4,5]} stroke={labelColor} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--sap-card-bg)', borderColor: 'var(--sap-card-border)', color: 'var(--sap-text)' }} />
                <Legend style={{ fontSize: '0.8rem' }} />
                <Line type="monotone" dataKey="V001" name="Apex Solutions" stroke="#3b82f6" strokeWidth={2.5} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="V002" name="Global Logistics" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="V003" name="Shenzhen Components" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" />
                <Line type="monotone" dataKey="V004" name="Reliable Supply" stroke="#8b5cf6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sap-card" style={{ background: 'linear-gradient(135deg, var(--sap-card-bg) 60%, rgba(16, 126, 62, 0.05))' }}>
          <div className="sap-card-header">
            <div>
              <span className="sap-card-title">Engine Recommendations Savings</span>
              <span className="sap-card-subtitle">Financial return on recommendation prioritization.</span>
            </div>
            <TrendingUp size={18} style={{ color: 'var(--sap-success-text)' }} />
          </div>
          <div className="sap-card-content" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', minHeight: 220, gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <span style={{ fontSize: '3rem', fontWeight: 800, fontFamily: 'var(--font-family-title)', color: 'var(--sap-success-text)' }}>
                ${analytics.costSavings.toLocaleString()}
              </span>
              <span className="sap-badge sap-badge-green" style={{ fontSize: '0.85rem' }}>Optimized Return</span>
            </div>
            
            <p style={{ fontSize: '0.9rem', color: 'var(--sap-text-secondary)', lineHeight: 1.5 }}>
              By implementing the weighted scoring model, procurement routes have bypassed high-cost quotes in favor of optimized vendor rates. The cumulative savings represent the purchase difference between optimized selections and baseline maximum market bids.
            </p>

            <div style={{ display: 'flex', gap: 16, borderTop: '1px solid var(--sap-border)', paddingTop: 16 }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--sap-text-secondary)', textTransform: 'uppercase' }}>Avg Score Deviation</span>
                <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>+12.4% Score Gain</p>
              </div>
              <div style={{ width: 1, backgroundColor: 'var(--sap-border)' }}></div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--sap-text-secondary)', textTransform: 'uppercase' }}>SLA Penalty Mitigation</span>
                <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>-28.5% Delays</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 2. SMART RECOMMENDATION VIEW COMPONENT
// ----------------------------------------------------
function RecommendationView({ materials, vendors, getHeaders, showToast }) {
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [quantity, setQuantity] = useState(500);
  const [loadingRec, setLoadingRec] = useState(false);
  const [result, setResult] = useState(null);

  const handleCalculate = async (e) => {
    e.preventDefault();
    if (!selectedMaterial) {
      showToast('Please select a material first.', 'error');
      return;
    }

    setLoadingRec(true);
    try {
      const res = await fetch(`${API_BASE}/recommendations`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ materialId: selectedMaterial, quantity: Number(quantity) })
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
        showToast('Optimal sourcing strategy resolved.');
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Optimization failed.', 'error');
      }
    } catch (err) {
      showToast('Connection to optimization matrix timed out.', 'error');
    } finally {
      setLoadingRec(false);
    }
  };

  const handleExportCSV = () => {
    if (!result || !result.recommendations) return;
    
    const matName = materials.find(m => m.id === selectedMaterial)?.name || 'Material';
    let csvContent = `data:text/csv;charset=utf-8,`;
    csvContent += `Smart Sourcing Recommendation Report - ${matName}\n`;
    csvContent += `Quantity Required: ${quantity}\n\n`;
    csvContent += `Rank,Vendor ID,Vendor Name,Price Score (40%),Delivery Score (30%),Quality Score (30%),Trend Adjustment,Recommendation Score,Risk Class\n`;
    
    result.recommendations.forEach((r, idx) => {
      csvContent += `${idx + 1},${r.vendorId},"${r.vendorName}",${r.priceScore},${r.deliveryScore},${r.qualityScore},${r.trendAdjustment || 0},${r.score},${r.riskLevel}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Sourcing_Recommendation_${selectedMaterial}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Recommendation Report exported to CSV.');
  };

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Sourcing Optimizer</h1>
          <p>Weighted scoring algorithm ranks vendors dynamically by price (40%), delivery (30%), and quality (30%).</p>
        </div>
      </div>

      <div className="sap-card">
        <div className="sap-card-header">
          <span className="sap-card-title">Run Sourcing Optimization</span>
        </div>
        <div className="sap-card-content">
          <form onSubmit={handleCalculate} style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="sap-form-group" style={{ flexGrow: 1, minWidth: 250, marginBottom: 0 }}>
              <label>Select Material SKU</label>
              <select className="sap-select" value={selectedMaterial} onChange={(e) => setSelectedMaterial(e.target.value)}>
                <option value="">-- Choose Material from Registry --</option>
                {materials.map(m => (
                  <option key={m.id} value={m.id}>{m.id} - {m.name} ({m.category})</option>
                ))}
              </select>
            </div>

            <div className="sap-form-group" style={{ width: 150, marginBottom: 0 }}>
              <label>Quantity Required</label>
              <input type="number" className="sap-input" value={quantity} onChange={(e) => setQuantity(e.target.value)} min={1} />
            </div>

            <button type="submit" className="sap-button" disabled={loadingRec} style={{ height: 38 }}>
              {loadingRec ? 'Running Math Engine...' : 'Run Optimization'}
            </button>
          </form>
        </div>
      </div>

      {result && (
        <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
          
          {/* Best Recommended Sourcing Card */}
          {result.recommendedVendor ? (
            <div className="sap-card" style={{ borderLeft: '6px solid var(--sap-primary)', background: 'linear-gradient(135deg, var(--sap-card-bg) 80%, rgba(10, 110, 209, 0.05))' }}>
              <div className="sap-card-header">
                <div>
                  <span className="sap-badge sap-badge-green" style={{ marginBottom: 4 }}>Primary Sourcing Recommendation</span>
                  <span className="sap-card-title" style={{ fontSize: '1.4rem', color: 'var(--sap-primary)' }}>
                    {result.recommendedVendor.vendorName}
                  </span>
                  <span className="sap-card-subtitle">{result.recommendedVendor.location}</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--sap-text-secondary)', textTransform: 'uppercase' }}>Optimized SLA Score</span>
                  <span className="sap-matrix-score">{result.recommendedVendor.score} <span style={{ fontSize: '1.1rem', color: 'var(--sap-text-secondary)' }}>/ 100</span></span>
                </div>
              </div>

              <div className="sap-card-content">
                <div className="sap-grid-3" style={{ marginBottom: 20 }}>
                  <div className="sap-bar-container">
                    <div className="sap-bar-label">
                      <span>Price Metric (40%)</span>
                      <strong>{result.recommendedVendor.priceScore}/100</strong>
                    </div>
                    <div className="sap-bar-outer">
                      <div className="sap-bar-inner price" style={{ width: `${result.recommendedVendor.priceScore}%` }}></div>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--sap-text-secondary)', display: 'block', marginTop: 4 }}>
                      Avg price: ${result.recommendedVendor.avgPrice?.toFixed(2)}
                    </span>
                  </div>

                  <div className="sap-bar-container">
                    <div className="sap-bar-label">
                      <span>Delivery Reliability (30%)</span>
                      <strong>{result.recommendedVendor.deliveryScore}/100</strong>
                    </div>
                    <div className="sap-bar-outer">
                      <div className="sap-bar-inner delivery" style={{ width: `${result.recommendedVendor.deliveryScore}%` }}></div>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--sap-text-secondary)', display: 'block', marginTop: 4 }}>
                      Avg shipment: {result.recommendedVendor.avgDelivery?.toFixed(1)} Days
                    </span>
                  </div>

                  <div className="sap-bar-container">
                    <div className="sap-bar-label">
                      <span>Quality Grade (30%)</span>
                      <strong>{result.recommendedVendor.qualityScore}/100</strong>
                    </div>
                    <div className="sap-bar-outer">
                      <div className="sap-bar-inner quality" style={{ width: `${result.recommendedVendor.qualityScore}%` }}></div>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--sap-text-secondary)', display: 'block', marginTop: 4 }}>
                      Historical rating: {result.recommendedVendor.avgRating?.toFixed(1)}/5
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, borderTop: '1px solid var(--sap-border)', paddingTop: 16, alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <TrendingUp size={16} style={{ color: 'var(--sap-primary)' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--sap-text-secondary)' }}>
                      {result.recommendedVendor.trendAdjustment !== 0 ? (
                        <span>Machine Learning adjustment applied: <strong style={{ color: result.recommendedVendor.trendAdjustment > 0 ? 'var(--sap-success-text)' : 'var(--sap-error-text)' }}>{result.recommendedVendor.trendAdjustment > 0 ? `+${result.recommendedVendor.trendAdjustment}` : result.recommendedVendor.trendAdjustment} points</strong> based on short-term price and SLA trends.</span>
                      ) : (
                        'Stable performance trend: No predictive score adjustments required.'
                      )}
                    </span>
                  </div>
                  
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="sap-button sap-button-secondary" onClick={handleExportCSV}>
                      <Download size={14} /> Export Report
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p>Sourcing solver resolved with no candidates.</p>
          )}

          {/* Sourcing Alternatives Listing */}
          <div className="sap-card">
            <div className="sap-card-header">
              <span className="sap-card-title">Sourcing Optimization Matrix & Rankings</span>
            </div>
            <div className="sap-card-content" style={{ padding: 0 }}>
              <div className="sap-table-container">
                <table className="sap-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Vendor</th>
                      <th>Location</th>
                      <th>Price Index</th>
                      <th>Delivery (SLA)</th>
                      <th>Quality</th>
                      <th>Score Breakdowns (P / D / Q)</th>
                      <th>Total Score</th>
                      <th>Risk</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.recommendations.map((rec, index) => (
                      <tr key={rec.vendorId} style={index === 0 ? { backgroundColor: 'rgba(10, 110, 209, 0.03)', fontWeight: 500 } : {}}>
                        <td>
                          {index === 0 ? (
                            <span className="sap-badge sap-badge-green" style={{ borderRadius: 4 }}>★ 1</span>
                          ) : (
                            <span>{index + 1}</span>
                          )}
                        </td>
                        <td><strong>{rec.vendorName}</strong></td>
                        <td>{rec.location}</td>
                        <td>${rec.avgPrice?.toFixed(2)}</td>
                        <td>{rec.avgDelivery?.toFixed(1)} Days</td>
                        <td>{rec.avgRating?.toFixed(1)} / 5</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, fontSize: '0.75rem' }}>
                            <span style={{ color: '#2563eb' }}>P: {rec.priceScore}</span>
                            <span style={{ color: '#d97706' }}>D: {rec.deliveryScore}</span>
                            <span style={{ color: '#16a34a' }}>Q: {rec.qualityScore}</span>
                          </div>
                        </td>
                        <td>
                          <strong>{rec.score}</strong>
                        </td>
                        <td>
                          <span className={`sap-badge sap-badge-${rec.riskLevel?.toLowerCase()}`}>
                            {rec.riskLevel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}

// ----------------------------------------------------
// 3. VENDOR REGISTRY COMPONENT
// ----------------------------------------------------
function VendorView({ vendors, activeRole, getHeaders, fetchData, showToast, executeSecureTransaction }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  
  // Form State
  const [vendorId, setVendorId] = useState('');
  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('Active');

  const handleOpenAdd = () => {
    setEditMode(false);
    setVendorId('');
    setName('');
    setContactName('');
    setPhone('');
    setEmail('');
    setLocation('');
    setStatus('Active');
    setShowModal(true);
  };

  const handleOpenEdit = (v) => {
    setEditMode(true);
    setVendorId(v.id);
    setName(v.name);
    setContactName(v.contactName || '');
    setPhone(v.phone || '');
    setEmail(v.email);
    setLocation(v.location || '');
    setStatus(v.status || 'Active');
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email) {
      showToast('Vendor Name and Email are mandatory fields.', 'error');
      return;
    }

    const actionText = editMode ? `Update Vendor ${name} (ID: ${vendorId})` : `Create Vendor ${name}`;

    executeSecureTransaction(actionText, async () => {
      const payload = { name, contactName, phone, email, location, status };
      
      try {
        const url = editMode ? `${API_BASE}/vendors/${vendorId}` : `${API_BASE}/vendors`;
        const method = editMode ? 'PUT' : 'POST';
        
        const res = await fetch(url, {
          method,
          headers: getHeaders(),
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          showToast(editMode ? 'Vendor card updated successfully.' : 'Vendor profile onboarded successfully.');
          setShowModal(false);
          fetchData();
        } else {
          const err = await res.json();
          showToast(err.error || 'Operation failed', 'error');
        }
      } catch (err) {
        showToast('Database server write timed out', 'error');
      }
    });
  };

  const handleDelete = (id) => {
    executeSecureTransaction(`Delete Vendor (ID: ${id})`, async () => {
      try {
        const res = await fetch(`${API_BASE}/vendors/${id}`, {
          method: 'DELETE',
          headers: getHeaders()
        });
        if (res.ok) {
          showToast('Vendor profile deleted.');
          fetchData();
        } else {
          const err = await res.json();
          showToast(err.error || 'Failed to delete vendor', 'error');
        }
      } catch (e) {
        showToast('Network error during deletion request', 'error');
      }
    });
  };

  const isRestricted = activeRole === 'Procurement Executive';

  // Filter logic
  const filteredVendors = vendors.filter(v => {
    const matchesSearch = v.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          v.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          v.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === '' || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Vendor Registry</h1>
          <p>Onboard, modify, and monitor commercial supplier directories.</p>
        </div>
        {!isRestricted && (
          <button className="sap-button" onClick={handleOpenAdd}>
            <Plus size={16} /> Onboard Vendor
          </button>
        )}
      </div>

      <div className="sap-card">
        <div className="sap-card-header">
          <div style={{ display: 'flex', gap: 12, width: '100%', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flexGrow: 1, minWidth: 240 }}>
              <input 
                type="text" 
                className="sap-input" 
                placeholder="Search vendors by ID, Name or Location..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: 34 }}
              />
              <Search size={16} style={{ position: 'absolute', left: 12, top: 10, opacity: 0.5 }} />
            </div>

            <select className="sap-select" style={{ width: 180 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Filter Status (All)</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="sap-card-content" style={{ padding: 0 }}>
          <div className="sap-table-container">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Vendor ID</th>
                  <th>Vendor Name</th>
                  <th>Contact Person</th>
                  <th>Location</th>
                  <th>Email</th>
                  <th>Status</th>
                  {!isRestricted && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredVendors.map(v => (
                  <tr key={v.id}>
                    <td><strong>{v.id}</strong></td>
                    <td>{v.name}</td>
                    <td>{v.contactName || 'N/A'}</td>
                    <td>{v.location || 'N/A'}</td>
                    <td>{v.email}</td>
                    <td>
                      <span className={`sap-badge ${v.status === 'Active' ? 'sap-badge-green' : 'sap-badge-neutral'}`}>
                        {v.status}
                      </span>
                    </td>
                    {!isRestricted && (
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="sap-icon-button" style={{ color: 'var(--sap-text)' }} onClick={() => handleOpenEdit(v)} title="Edit Vendor">
                            <Edit3 size={15} />
                          </button>
                          <button className="sap-icon-button" style={{ color: 'var(--sap-error-text)' }} onClick={() => handleDelete(v.id)} title="Delete Vendor">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Add/Edit */}
      {showModal && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <span>{editMode ? 'Edit Vendor Details' : 'Onboard New Vendor'}</span>
              <button className="sap-button sap-button-secondary" style={{ border: 'none', padding: 4 }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="sap-modal-body">
                <div className="sap-form-group">
                  <label>Vendor Business Name *</label>
                  <input type="text" className="sap-input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                
                <div className="sap-form-group">
                  <label>Contact Name</label>
                  <input type="text" className="sap-input" value={contactName} onChange={(e) => setContactName(e.target.value)} />
                </div>

                <div className="sap-grid-2" style={{ gap: 10, gridTemplateColumns: '1fr 1fr' }}>
                  <div className="sap-form-group">
                    <label>Phone Line</label>
                    <input type="text" className="sap-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="sap-form-group">
                    <label>Email Address *</label>
                    <input type="email" className="sap-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                </div>

                <div className="sap-form-group">
                  <label>Operations Headquarters (Location)</label>
                  <input type="text" className="sap-input" value={location} placeholder="City, Country" onChange={(e) => setLocation(e.target.value)} />
                </div>

                <div className="sap-form-group">
                  <label>Contract Status</label>
                  <select className="sap-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-button sap-button-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="sap-button">Save Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 4. MATERIAL DIRECTORY COMPONENT
// ----------------------------------------------------
function MaterialView({ materials, activeRole, getHeaders, fetchData, showToast, executeSecureTransaction }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Form State
  const [materialId, setMaterialId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [uom, setUom] = useState('PC');

  const isRestricted = activeRole === 'Procurement Executive';

  const handleOpenAdd = () => {
    setEditMode(false);
    setMaterialId('');
    setName('');
    setCategory('Electronics');
    setUom('PC');
    setShowModal(true);
  };

  const handleOpenEdit = (m) => {
    setEditMode(true);
    setMaterialId(m.id);
    setName(m.name);
    setCategory(m.category);
    setUom(m.uom);
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name) {
      showToast('Material Name is required.', 'error');
      return;
    }

    const actionText = editMode ? `Update Material ${name} (ID: ${materialId})` : `Create Material ${name}`;

    executeSecureTransaction(actionText, async () => {
      const payload = { name, category, uom };

      try {
        const url = editMode ? `${API_BASE}/materials/${materialId}` : `${API_BASE}/materials`;
        const method = editMode ? 'PUT' : 'POST';

        const res = await fetch(url, {
          method,
          headers: getHeaders(),
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          showToast(editMode ? 'Material record modified.' : 'Material SKU cataloged successfully.');
          setShowModal(false);
          fetchData();
        } else {
          const err = await res.json();
          showToast(err.error || 'Operation failed', 'error');
        }
      } catch (e) {
        showToast('Database write transaction failed', 'error');
      }
    });
  };

  const handleDelete = (id) => {
    executeSecureTransaction(`Delete Material (ID: ${id})`, async () => {
      try {
        const res = await fetch(`${API_BASE}/materials/${id}`, {
          method: 'DELETE',
          headers: getHeaders()
        });
        if (res.ok) {
          showToast('Material deleted from database index.');
          fetchData();
        } else {
          const err = await res.json();
          showToast(err.error || 'Deletion restricted.', 'error');
        }
      } catch (e) {
        showToast('Network error during deletion', 'error');
      }
    });
  };

  const filteredMaterials = materials.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          m.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === '' || m.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Material Directory</h1>
          <p>Maintain corporate raw materials, components and packaging SKU registries.</p>
        </div>
        {activeRole === 'Procurement Manager' && (
          <button className="sap-button" onClick={handleOpenAdd}>
            <Plus size={16} /> Register SKU
          </button>
        )}
      </div>

      <div className="sap-card">
        <div className="sap-card-header">
          <div style={{ display: 'flex', gap: 12, width: '100%', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flexGrow: 1, minWidth: 240 }}>
              <input 
                type="text" 
                className="sap-input" 
                placeholder="Search catalog by SKU ID or Material Name..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: 34 }}
              />
              <Search size={16} style={{ position: 'absolute', left: 12, top: 10, opacity: 0.5 }} />
            </div>

            <select className="sap-select" style={{ width: 200 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">Category (All)</option>
              <option value="Electronics">Electronics</option>
              <option value="Raw Materials">Raw Materials</option>
              <option value="Packaging">Packaging</option>
            </select>
          </div>
        </div>

        <div className="sap-card-content" style={{ padding: 0 }}>
          <div className="sap-table-container">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Material ID</th>
                  <th>Material SKU Name</th>
                  <th>Category Group</th>
                  <th>Unit of Measure (UOM)</th>
                  {activeRole === 'Procurement Manager' && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredMaterials.map(m => (
                  <tr key={m.id}>
                    <td><strong>{m.id}</strong></td>
                    <td>{m.name}</td>
                    <td>
                      <span className="sap-badge sap-badge-neutral" style={{ textTransform: 'capitalize' }}>
                        {m.category}
                      </span>
                    </td>
                    <td>{m.uom}</td>
                    {activeRole === 'Procurement Manager' && (
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="sap-icon-button" style={{ color: 'var(--sap-text)' }} onClick={() => handleOpenEdit(m)} title="Edit SKU">
                            <Edit3 size={15} />
                          </button>
                          <button className="sap-icon-button" style={{ color: 'var(--sap-error-text)' }} onClick={() => handleDelete(m.id)} title="Delete SKU">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <span>{editMode ? 'Edit Material SKU' : 'Catalog New Material'}</span>
              <button className="sap-button sap-button-secondary" style={{ border: 'none', padding: 4 }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="sap-modal-body">
                <div className="sap-form-group">
                  <label>Material SKU Name *</label>
                  <input type="text" className="sap-input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>

                <div className="sap-form-group">
                  <label>Asset Category</label>
                  <select className="sap-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Electronics">Electronics</option>
                    <option value="Raw Materials">Raw Materials</option>
                    <option value="Packaging">Packaging</option>
                  </select>
                </div>

                <div className="sap-form-group">
                  <label>Unit of Measure (UOM)</label>
                  <select className="sap-select" value={uom} onChange={(e) => setUom(e.target.value)}>
                    <option value="PC">PC (Pieces)</option>
                    <option value="KG">KG (Kilograms)</option>
                    <option value="M">M (Meters)</option>
                    <option value="L">L (Liters)</option>
                  </select>
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-button sap-button-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="sap-button">Save SKU</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 5. PURCHASE HISTORY / LEDGER COMPONENT
// ----------------------------------------------------
function PurchaseView({ purchases, vendors, materials, activeRole, getHeaders, fetchData, showToast, executeSecureTransaction }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Form State
  const [vendorId, setVendorId] = useState('');
  const [materialId, setMaterialId] = useState('');
  const [quantity, setQuantity] = useState(500);
  const [unitPrice, setUnitPrice] = useState(10.00);
  const [deliveryDays, setDeliveryDays] = useState(5);
  const [qualityRating, setQualityRating] = useState(5);
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);

  const handleOpenAdd = () => {
    // Defaults to active vendors and registered materials
    const activeVendors = vendors.filter(v => v.status === 'Active');
    setVendorId(activeVendors[0]?.id || '');
    setMaterialId(materials[0]?.id || '');
    setQuantity(500);
    setUnitPrice(10.0);
    setDeliveryDays(5);
    setQualityRating(5);
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!vendorId || !materialId || !quantity || !unitPrice || !deliveryDays || !qualityRating) {
      showToast('All transaction fields are mandatory.', 'error');
      return;
    }

    const vendorName = vendors.find(v => v.id === vendorId)?.name || vendorId;
    const matName = materials.find(m => m.id === materialId)?.name || materialId;
    const actionText = `Record Purchase — ${matName} from ${vendorName} (Qty: ${quantity})`;

    executeSecureTransaction(actionText, async () => {
      const payload = {
        vendorId,
        materialId,
        quantity: Number(quantity),
        unitPrice: Number(unitPrice),
        deliveryDays: Number(deliveryDays),
        qualityRating: Number(qualityRating),
        purchaseDate
      };

      try {
        const res = await fetch(`${API_BASE}/purchases`, {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          showToast('Purchase invoice recorded successfully.');
          setShowModal(false);
          fetchData();
        } else {
          const err = await res.json();
          showToast(err.error || 'Failed to record transaction', 'error');
        }
      } catch (e) {
        showToast('Connection to transaction log aborted.', 'error');
      }
    });
  };

  const filteredPurchases = purchases.filter(p => {
    const matchesSearch = p.materialName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesVendor = vendorFilter === '' || p.vendorId === vendorFilter;
    return matchesSearch && matchesVendor;
  });

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Sourcing Ledger</h1>
          <p>Archive and record completed material purchase invoices for performance scoring evaluations.</p>
        </div>
        <button className="sap-button" onClick={handleOpenAdd}>
          <Plus size={16} /> Record Purchase
        </button>
      </div>

      <div className="sap-card">
        <div className="sap-card-header">
          <div style={{ display: 'flex', gap: 12, width: '100%', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flexGrow: 1, minWidth: 240 }}>
              <input 
                type="text" 
                className="sap-input" 
                placeholder="Search transaction log by ID or Material SKU..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: 34 }}
              />
              <Search size={16} style={{ position: 'absolute', left: 12, top: 10, opacity: 0.5 }} />
            </div>

            <select className="sap-select" style={{ width: 220 }} value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)}>
              <option value="">Vendor Origin (All)</option>
              {vendors.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="sap-card-content" style={{ padding: 0 }}>
          <div className="sap-table-container">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Purchase ID</th>
                  <th>Order Date</th>
                  <th>Material / SKU</th>
                  <th>Vendor Source</th>
                  <th>Volume / Qty</th>
                  <th>Unit Rate</th>
                  <th>Total Cost</th>
                  <th>SLA Days</th>
                  <th>Quality Rating</th>
                </tr>
              </thead>
              <tbody>
                {filteredPurchases.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.id}</strong></td>
                    <td>{p.purchaseDate}</td>
                    <td>{p.materialName} <span style={{ fontSize: '0.75rem', color: 'var(--sap-text-secondary)' }}>({p.materialId})</span></td>
                    <td>{p.vendorName}</td>
                    <td>{p.quantity.toLocaleString()} {p.uom}</td>
                    <td>${p.unitPrice.toFixed(2)}</td>
                    <td><strong>${(p.quantity * p.unitPrice).toLocaleString()}</strong></td>
                    <td>{p.deliveryDays} Days</td>
                    <td>
                      <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                        <span style={{ fontWeight: 600 }}>{p.qualityRating}</span>
                        <span style={{ color: p.qualityRating >= 4 ? '#e78c07' : '#94a3b8' }}>★</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showModal && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <span>Log Sourcing Invoice</span>
              <button className="sap-button sap-button-secondary" style={{ border: 'none', padding: 4 }} onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="sap-modal-body">
                <div className="sap-form-group">
                  <label>Source Vendor Business *</label>
                  <select className="sap-select" value={vendorId} onChange={(e) => setVendorId(e.target.value)} required>
                    {vendors.filter(v => v.status === 'Active').map(v => (
                      <option key={v.id} value={v.id}>{v.name} ({v.id})</option>
                    ))}
                  </select>
                </div>

                <div className="sap-form-group">
                  <label>Material SKU *</label>
                  <select className="sap-select" value={materialId} onChange={(e) => setMaterialId(e.target.value)} required>
                    {materials.map(m => (
                      <option key={m.id} value={m.id}>{m.id} - {m.name}</option>
                    ))}
                  </select>
                </div>

                <div className="sap-grid-2" style={{ gap: 10, gridTemplateColumns: '1fr 1fr' }}>
                  <div className="sap-form-group">
                    <label>Quantity Ordered *</label>
                    <input type="number" className="sap-input" value={quantity} onChange={(e) => setQuantity(e.target.value)} min={1} required />
                  </div>
                  <div className="sap-form-group">
                    <label>Unit Contract Price ($) *</label>
                    <input type="number" step="0.01" className="sap-input" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} min={0.01} required />
                  </div>
                </div>

                <div className="sap-grid-2" style={{ gap: 10, gridTemplateColumns: '1fr 1fr' }}>
                  <div className="sap-form-group">
                    <label>Actual Delivery Speed (Days) *</label>
                    <input type="number" className="sap-input" value={deliveryDays} onChange={(e) => setDeliveryDays(e.target.value)} min={1} required />
                  </div>
                  <div className="sap-form-group">
                    <label>Inspection Quality Rating (1-5) *</label>
                    <select className="sap-select" value={qualityRating} onChange={(e) => setQualityRating(e.target.value)} required>
                      <option value="5">5 - Excellent (No defects)</option>
                      <option value="4">4 - Good (Acceptable deviation)</option>
                      <option value="3">3 - Standard (Minor defects)</option>
                      <option value="2">2 - Fair (Rework required)</option>
                      <option value="1">1 - Defective Rejected</option>
                    </select>
                  </div>
                </div>

                <div className="sap-form-group">
                  <label>Order Completed Date</label>
                  <input type="date" className="sap-input" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required />
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-button sap-button-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="sap-button">Post Ledger Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 6. RISK COCKPIT COMPONENT
// ----------------------------------------------------
function RiskView({ risks, alerts, activeRole, getHeaders, fetchData, showToast, executeSecureTransaction }) {
  const [activeTab, setActiveTab] = useState('summary');

  const handleResolveAlert = (id) => {
    executeSecureTransaction(`Resolve Alert (ID: ${id})`, async () => {
      try {
        const res = await fetch(`${API_BASE}/alerts/${id}/resolve`, {
          method: 'PUT',
          headers: getHeaders()
        });
        if (res.ok) {
          showToast('System Alert marked as Resolved.');
          fetchData();
        } else {
          const err = await res.json();
          showToast(err.error || 'Failed to update alert status', 'error');
        }
      } catch (e) {
        showToast('Network error during resolve transaction', 'error');
      }
    });
  };

  const getRiskClass = (level) => {
    if (level === 'Red') return 'sap-badge-red';
    if (level === 'Yellow') return 'sap-badge-yellow';
    return 'sap-badge-green';
  };

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Vendor Risk Cockpit</h1>
          <p>Evaluate supplier performance stability index, price volatility logs, and active operational exceptions.</p>
        </div>
      </div>

      <div className="sap-tabs">
        <button className={`sap-tab ${activeTab === 'summary' ? 'active' : ''}`} onClick={() => setActiveTab('summary')}>
          Risk Distribution Cockpit
        </button>
        <button className={`sap-tab ${activeTab === 'alerts' ? 'active' : ''}`} onClick={() => setActiveTab('alerts')}>
          Operational Exception Log ({alerts.filter(a => !a.resolved).length})
        </button>
      </div>

      {activeTab === 'summary' && (
        <div className="sap-card" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="sap-card-header">
            <span className="sap-card-title">Commercial Risk Portfolio</span>
          </div>
          <div className="sap-card-content" style={{ padding: 0 }}>
            <div className="sap-table-container">
              <table className="sap-table">
                <thead>
                  <tr>
                    <th>Vendor Name</th>
                    <th>Risk Category</th>
                    <th>Avg SLA Delivery</th>
                    <th>Avg Inspection Rating</th>
                    <th>Price Fluctuation Deviation</th>
                    <th>Delay SLA Defect Rate</th>
                    <th>Performance Evaluation Context</th>
                  </tr>
                </thead>
                <tbody>
                  {risks.map(r => (
                    <tr key={r.vendorId}>
                      <td><strong>{r.vendorName}</strong> <span style={{ fontSize: '0.75rem', color: 'var(--sap-text-secondary)' }}>({r.vendorId})</span></td>
                      <td>
                        <span className={`sap-badge ${getRiskClass(r.riskLevel)}`}>
                          {r.riskLevel} Risk
                        </span>
                      </td>
                      <td>{r.avgDeliveryDays} Days</td>
                      <td>{r.avgQualityRating} / 5</td>
                      <td>
                        <span style={{ color: r.priceVolatilityPercent > 15 ? 'var(--sap-warning-text)' : 'inherit' }}>
                          ±{r.priceVolatilityPercent}%
                        </span>
                      </td>
                      <td>
                        <span style={{ color: r.delayRatePercent > 20 ? 'var(--sap-error-text)' : 'inherit' }}>
                          {r.delayRatePercent.toFixed(1)}% delayed
                        </span>
                      </td>
                      <td>
                        <ul style={{ paddingLeft: 14, fontSize: '0.8rem', color: 'var(--sap-text-secondary)' }}>
                          {r.riskReasons.map((reason, idx) => (
                            <li key={idx}>{reason}</li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="sap-card" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="sap-card-header">
            <span className="sap-card-title">Automated Exception Notifications</span>
          </div>
          <div className="sap-card-content" style={{ padding: 0 }}>
            <div className="sap-table-container">
              <table className="sap-table">
                <thead>
                  <tr>
                    <th>Alert ID</th>
                    <th>Vendor Affected</th>
                    <th>Alert Type</th>
                    <th>Severity</th>
                    <th>Incident Logs & Message</th>
                    <th>Date Raised</th>
                    <th>Status</th>
                    {activeRole === 'Procurement Manager' && <th style={{ textAlign: 'right' }}>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {alerts.map(a => (
                    <tr key={a.id} style={!a.resolved ? { fontWeight: 500 } : { opacity: 0.65 }}>
                      <td><strong>{a.id}</strong></td>
                      <td>{a.vendorName}</td>
                      <td>
                        <span style={{ fontWeight: 600 }}>{a.alertType}</span>
                      </td>
                      <td>
                        <span className={`sap-badge ${a.severity === 'High' ? 'sap-badge-red' : a.severity === 'Medium' ? 'sap-badge-yellow' : 'sap-badge-neutral'}`}>
                          {a.severity}
                        </span>
                      </td>
                      <td>{a.message}</td>
                      <td>{a.date}</td>
                      <td>
                        {a.resolved ? (
                          <span className="sap-badge sap-badge-green">Resolved</span>
                        ) : (
                          <span className="sap-badge sap-badge-red" style={{ animation: 'pulse 2s infinite' }}>Active Exception</span>
                        )}
                      </td>
                      {activeRole === 'Procurement Manager' && (
                        <td style={{ textAlign: 'right' }}>
                          {!a.resolved && (
                            <button className="sap-button sap-button-secondary" style={{ padding: '3px 8px', fontSize: '0.75rem' }} onClick={() => handleResolveAlert(a.id)}>
                              Acknowledge & Resolve
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      <style>{`
        @keyframes pulse { 0% { opacity: 0.7; } 50% { opacity: 1; } 100% { opacity: 0.7; } }
      `}</style>
    </div>
  );
}

// ----------------------------------------------------
// 7. AI INSIGHTS COCKPIT COMPONENT
// ----------------------------------------------------
function InsightsView({ insights }) {
  const getInsightClass = (type) => {
    if (type === 'Risk Mitigation' || type === 'Declining Performance') return 'declining';
    if (type === 'Cost Inflation') return 'inflation';
    return '';
  };

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Cognitive Sourcing Insights</h1>
          <p>Machine-learning style heuristics scan purchase datasets to identify price escalations, delivery warnings, and routing alternatives.</p>
        </div>
      </div>

      <div className="sap-grid-2">
        <div className="sap-card">
          <div className="sap-card-header">
            <span className="sap-card-title">Cognitive Sourcing Signals</span>
            <span className="sap-badge sap-badge-green">AI Active Engine</span>
          </div>
          <div className="sap-card-content">
            {insights.map((ins, idx) => (
              <div key={idx} className={`sap-insight-card ${getInsightClass(ins.type)}`}>
                <div className="sap-insight-title-group">
                  <span className="sap-insight-title">{ins.title}</span>
                  <span className={`sap-badge ${ins.severity === 'High' ? 'sap-badge-red' : ins.severity === 'Medium' ? 'sap-badge-yellow' : 'sap-badge-neutral'}`} style={{ fontSize: '0.65rem' }}>
                    {ins.type}
                  </span>
                </div>
                <p className="sap-insight-desc">{ins.message}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="sap-card">
          <div className="sap-card-header">
            <span className="sap-card-title">Predictive Sourcing Simulation</span>
          </div>
          <div className="sap-card-content" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ backgroundColor: 'rgba(100,116,139,0.03)', border: '1px solid var(--sap-border)', padding: 16, borderRadius: 'var(--border-radius)' }}>
              <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 4 }}>Delivery Lead Time Forecasting</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--sap-text-secondary)', lineHeight: 1.4 }}>
                Exponential moving averages project that due to supply port congestion in East Asia, Shenzhen Precision (V003) delivery schedules for microprocessor core units will swell to <strong>15.4 days</strong> next month.Sourcing from Munich (V001) will mitigate delay exposures.
              </p>
            </div>

            <div style={{ backgroundColor: 'rgba(100,116,139,0.03)', border: '1px solid var(--sap-border)', padding: 16, borderRadius: 'var(--border-radius)' }}>
              <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 4 }}>Price Volatility Alert</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--sap-text-secondary)', lineHeight: 1.4 }}>
                Copper raw assets (M003) exhibit high volatility indices (std dev &gt; 15%). Spot contracts indicate that supplier Global Logistics (V002) has increased bid requests by 20.8% in recent invoices. Long term indexing is advised.
              </p>
            </div>

            <div style={{ backgroundColor: 'rgba(100,116,139,0.03)', border: '1px solid var(--sap-border)', padding: 16, borderRadius: 'var(--border-radius)' }}>
              <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 4 }}>Automated Routing Suggestion</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--sap-text-secondary)', lineHeight: 1.4 }}>
                Alpha Manufacturing (V006) average inspection quality rate has dropped below standard threshold limits (2.8/5). AI advises locking further requisitions on Microprocessor SKU (M001) and redirecting allocations to Euro-bidders.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 8. AUDIT TRAIL & REPORTS COMPONENT
// ----------------------------------------------------
function AuditView({ auditLogs, purchases, vendors, materials, showToast }) {
  const [activeTab, setActiveTab] = useState('audits');

  // Export Recommendation Report
  const handleExportPerformanceReport = () => {
    let csvContent = `data:text/csv;charset=utf-8,`;
    csvContent += `Supplier Performance Audit Ledger\n`;
    csvContent += `Date Generated: ${new Date().toISOString().split('T')[0]}\n\n`;
    csvContent += `Vendor ID,Vendor Name,Location,Status,Historical Invoices\n`;
    
    vendors.forEach(v => {
      const vInvCount = purchases.filter(p => p.vendorId === v.id).length;
      csvContent += `${v.id},"${v.name}","${v.location}",${v.status},${vInvCount}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Vendor_Performance_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Performance Audit Report exported to CSV.');
  };

  const handleExportAuditCSV = () => {
    let csvContent = `data:text/csv;charset=utf-8,`;
    csvContent += `Procurement Security Audit Logs\n`;
    csvContent += `Date Range: 2026-01-01 to 2026-12-31\n\n`;
    csvContent += `Audit ID,Timestamp,User ID,Role,Action Type,Module,Operation Details\n`;
    
    auditLogs.forEach(log => {
      csvContent += `${log.id},${log.timestamp},${log.userId},"${log.userRole}",${log.action},${log.entity},"${log.details}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Procurement_Audit_Logs.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Audit logs database dump exported to CSV.');
  };

  return (
    <div>
      <div className="sap-page-header">
        <div className="sap-page-title-group">
          <h1>Security & Compliance Auditor</h1>
          <p>Access-controlled ledger documenting database writes, authentication access logs, and export reporting operations.</p>
        </div>
      </div>

      <div className="sap-tabs">
        <button className={`sap-tab ${activeTab === 'audits' ? 'active' : ''}`} onClick={() => setActiveTab('audits')}>
          System Audit Trail Logs
        </button>
        <button className={`sap-tab ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>
          Corporate Sourcing Reports
        </button>
      </div>

      {activeTab === 'audits' && (
        <div className="sap-card" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="sap-card-header">
            <span className="sap-card-title">Security & Action Logs</span>
            <button className="sap-button sap-button-secondary" onClick={handleExportAuditCSV}>
              <Download size={14} /> Export Audit Log CSV
            </button>
          </div>
          <div className="sap-card-content" style={{ padding: 0 }}>
            <div className="sap-table-container">
              <table className="sap-table">
                <thead>
                  <tr>
                    <th>Log ID</th>
                    <th>Timestamp</th>
                    <th>User ID</th>
                    <th>User Role</th>
                    <th>Action</th>
                    <th>Module / Entity</th>
                    <th>Action Details Context</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map(log => (
                    <tr key={log.id} style={log.action === 'UNAUTHORIZED_ACCESS' ? { color: 'var(--sap-error-text)', backgroundColor: 'var(--sap-error-bg)' } : {}}>
                      <td><strong>{log.id}</strong></td>
                      <td style={{ fontSize: '0.8rem' }}>{new Date(log.timestamp).toLocaleString()}</td>
                      <td><code>{log.userId}</code></td>
                      <td>
                        <span className={`sap-badge ${log.userRole === 'Procurement Manager' ? 'sap-badge-green' : log.userRole === 'Vendor Administrator' ? 'sap-badge-neutral' : 'sap-badge-yellow'}`}>
                          {log.userRole}
                        </span>
                      </td>
                      <td>
                        <strong style={log.action === 'UNAUTHORIZED_ACCESS' ? { color: 'var(--sap-error-text)' } : {}}>
                          {log.action}
                        </strong>
                      </td>
                      <td>{log.entity}</td>
                      <td>{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="sap-card" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="sap-card-header">
            <span className="sap-card-title">Executive Sourcing Ledger Operations</span>
          </div>
          <div className="sap-card-content" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--sap-border)', paddingBottom: 16 }}>
              <div>
                <strong>Supplier Compliance Performance Audit Report</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--sap-text-secondary)', marginTop: 4 }}>
                  Generates historical volume details, location indexes, and compliance metrics for all commercial suppliers.
                </p>
              </div>
              <button className="sap-button" onClick={handleExportPerformanceReport}>
                <Download size={14} /> Export Supplier Report
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--sap-border)', paddingBottom: 16 }}>
              <div>
                <strong>Procurement Financial Spend Report</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--sap-text-secondary)', marginTop: 4 }}>
                  Detailed transaction sheets containing quantity lists, contract unit rates, and totals for current fiscal cycle.
                </p>
              </div>
              <button className="sap-button" onClick={() => {
                let csvContent = `data:text/csv;charset=utf-8,`;
                csvContent += `Procurement Financial Spend Ledger\n\n`;
                csvContent += `Purchase ID,Date,Material Name,Vendor Name,Quantity,UnitPrice,TotalSpend\n`;
                purchases.forEach(p => {
                  csvContent += `${p.id},${p.purchaseDate},"${p.materialName}","${p.vendorName}",${p.quantity},${p.unitPrice},${(p.quantity * p.unitPrice).toFixed(2)}\n`;
                });
                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", `Procurement_Financial_Report.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                showToast('Financial Spend Report exported to CSV.');
              }}>
                <Download size={14} /> Export Financial Report
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>Material Catalog Index Directory</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--sap-text-secondary)', marginTop: 4 }}>
                  Listing of active asset SKU indexes, category mappings, and assigned Units of Measure (UOM).
                </p>
              </div>
              <button className="sap-button" onClick={() => {
                let csvContent = `data:text/csv;charset=utf-8,`;
                csvContent += `Material Catalog Registry\n\n`;
                csvContent += `Material ID,Material Name,Category,Unit of Measure\n`;
                materials.forEach(m => {
                  csvContent += `${m.id},"${m.name}",${m.category},${m.uom}\n`;
                });
                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", `Material_Catalog_Index.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                showToast('Material SKU Catalog index exported to CSV.');
              }}>
                <Download size={14} /> Export SKU Catalog
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// 9. MODERN SAAS LOGON PORTAL COMPONENT
// ----------------------------------------------------
function LogonPortal({ handleLogon, darkTheme, toggleTheme, notification }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [logonError, setLogonError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLogonError('');
    setLoading(true);

    // Call backend using client '100' and language 'EN' behind the scenes to maintain API compatibility
    const result = await handleLogon('100', username, password, 'EN');
    if (!result.success) {
      setLogonError(result.error);
      setLoading(false);
    }
  };

  const fillQuickLogon = (user) => {
    setUsername(user);
    setPassword('password123');
  };

  return (
    <div className="sap-logon-screen">
      <div className="sap-logon-container">
        <div className="sap-logon-form-panel" style={{ width: '100%', maxWidth: 400, margin: 'auto', padding: '30px 20px' }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="var(--sap-primary)" strokeWidth="2.5" style={{ width: 44, height: 44, margin: '0 auto 12px' }}>
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--sap-text)' }}>Procurement Portal</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--sap-text-secondary)', marginTop: 4 }}>Sign in to manage your sourcing network</p>
          </div>

          {logonError && (
            <div className="sap-logon-error-banner" style={{ margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{logonError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="sap-form-group" style={{ marginBottom: 0 }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--sap-text)' }}>Username</label>
              <input 
                type="text" 
                className="sap-input" 
                placeholder="e.g. manager, executive"
                value={username} 
                onChange={(e) => setUsername(e.target.value)} 
                required 
                autoFocus 
              />
            </div>

            <div className="sap-form-group" style={{ marginBottom: 0 }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--sap-text)' }}>Password</label>
              <input 
                type="password" 
                className="sap-input" 
                placeholder="••••••••"
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
              />
            </div>

            <button 
              type="submit" 
              className="sap-button sap-logon-submit-btn" 
              disabled={loading}
              style={{ width: '100%', height: 38, marginTop: 8 }}
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: 24, borderTop: '1px solid var(--sap-border)', paddingTop: 18 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--sap-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 8 }}>Demo Accounts:</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button type="button" className="sap-logon-quick-btn-saas" onClick={() => fillQuickLogon('manager')}>
                Manager
              </button>
              <button type="button" className="sap-logon-quick-btn-saas" onClick={() => fillQuickLogon('executive')}>
                Executive
              </button>
              <button type="button" className="sap-logon-quick-btn-saas" onClick={() => fillQuickLogon('vendor_admin')}>
                Vendor Admin
              </button>
            </div>
            <span style={{ fontSize: '0.7rem', color: 'var(--sap-text-secondary)', display: 'block', marginTop: 10 }}>
              * Password for all demo accounts is <strong>password123</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

