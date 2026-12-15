import { translate, translateNode, useLanguage } from './i18n/index.js';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Demo from './pages/Demo';
import ModelComparison from './pages/ModelComparison';
import Projects from './pages/Projects';
import Security from './pages/Security';
import BehavioralSecurity from './pages/BehavioralSecurity';
import SystemStatus from './pages/SystemStatus';
import About from './pages/About';
import Biometrics from './pages/Biometrics';
import MouseTracking from './pages/MouseTracking';
import AuditLogs from './pages/AuditLogs';
import Settings from './pages/Settings';
import SecurityVerification from './pages/SecurityVerification';
import Research from './pages/Research';
import IntegrationTests from './pages/IntegrationTests';
function DemoGate(){ useLanguage();const {user,loading}=useAuth(); return loading ? <div className="p-10 text-white">{translate("Loading session…")}</div> : user ? <MainLayout/> : <Navigate to="/login" replace/>;}
export default function App(){ useLanguage();return <Routes><Route path="/login" element={<Login/>}/><Route element={<DemoGate/>}><Route path="/dashboard" element={<Dashboard/>}/><Route path="/demo" element={<Demo/>}/><Route path="/model-comparison" element={<ModelComparison/>}/><Route path="/projects" element={<Projects/>}/><Route path="/security" element={<Security/>}/><Route path="/behavioral-security" element={<BehavioralSecurity/>}/><Route path="/biometrics" element={<Biometrics/>}/><Route path="/mouse-tracking" element={<MouseTracking/>}/><Route path="/audit-logs" element={<AuditLogs/>}/><Route path="/security-verification" element={<SecurityVerification/>}/><Route path="/settings" element={<Settings/>}/><Route path="/research" element={<Research/>}/><Route path="/integration-tests" element={<IntegrationTests/>}/><Route path="/system-status" element={<SystemStatus/>}/><Route path="/about" element={<About/>}/></Route><Route path="*" element={<Navigate to="/dashboard" replace/>}/></Routes>}
