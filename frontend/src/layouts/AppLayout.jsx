import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, BarChart3 } from 'lucide-react';
import Sidebar from '../components/Sidebar';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#040914] text-slate-100 relative">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Mobile header bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-30 glass-panel rounded-none border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-600 flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-sm tracking-tight">Zephyrlink Geo</span>
        </div>
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg text-slate-200 hover:bg-white/10"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Main page content area */}
      <main className="flex-1 lg:ml-[264px] pt-16 lg:pt-0 relative z-10 min-w-0">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-7">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
