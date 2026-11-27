import React, { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { MobileNav } from './MobileNav';

interface MainLayoutProps {
  children: ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex justify-center">
      <div className="w-full max-w-6xl flex min-h-screen">
        {/* Left Sidebar */}
        <Sidebar />

        {/* Center Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-zinc-800 pb-20 md:pb-6">
          <Navbar />
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>

        {/* Right Sidebar Widget Panel (Desktop) */}
        <aside className="hidden lg:block w-80 p-6 sticky top-0 h-screen overflow-y-auto">
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 flex flex-col gap-3">
            <h4 className="text-sm font-bold text-zinc-200">About Pulse</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              A realistic production-grade social platform built with Node.js, Express, TypeScript, Prisma, PostgreSQL, and Socket.IO.
            </p>
          </div>
        </aside>
      </div>

      {/* Bottom Navigation for Mobile */}
      <MobileNav />
    </div>
  );
};
