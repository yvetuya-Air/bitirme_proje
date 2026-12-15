import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import SecurityResponse from '../components/SecurityResponse';
import NotificationCenter from '../components/NotificationCenter';
export default function MainLayout() {
 const [open,setOpen] = useState(false);
 return <div className="min-h-screen bg-[#0e1930] text-slate-200"><Sidebar open={open} onClose={() => setOpen(false)}/><div className="lg:pl-72"><Header onMenu={() => setOpen(true)}/><main className="mx-auto max-w-7xl p-5 sm:p-8 lg:p-10"><SecurityResponse/><Outlet/></main></div><NotificationCenter/></div>;
}
