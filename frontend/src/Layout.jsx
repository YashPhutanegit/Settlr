import React, { useState } from 'react';
import { Menu, X, Sun, Moon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from './context/ThemeContext';

export default function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-parchment dark:bg-obsidian font-body text-navy dark:text-offwhite selection:bg-gold dark:selection:bg-bronze selection:text-navy dark:selection:text-obsidian overflow-x-hidden relative transition-colors duration-300">

      {/* Succession Monogram Glass Navbar */}
      <div className="sticky top-0 z-50 w-full shadow-[0_10px_30px_rgba(10,25,47,0.05)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
        <nav className="border-b-[1px] border-navy dark:border-offwhite/20 px-4 py-3 md:px-8 md:py-5 flex justify-between items-center bg-parchment/80 dark:bg-[#0A0D14]/80 backdrop-blur-xl transition-all duration-500">
          
          <div className="relative group flex items-center cursor-pointer">
            <div className="absolute inset-0 bg-gold/20 dark:bg-bronze/20 blur-xl transition-opacity duration-500 opacity-0 group-hover:opacity-100"></div>
            <h1 className="relative text-2xl md:text-3xl lg:text-4xl font-heading font-bold tracking-widest uppercase text-navy dark:text-offwhite transition-transform duration-300 flex items-center gap-1.5 group-hover:scale-[1.02]">
              <span className="bg-navy dark:bg-offwhite text-parchment dark:text-obsidian px-2.5 py-1 md:px-3 md:py-1 leading-none shadow-[4px_4px_0_rgba(197,160,89,1)] dark:shadow-[4px_4px_0_rgba(140,106,60,1)] border-[1px] border-navy dark:border-offwhite transition-all duration-300 group-hover:shadow-[2px_2px_0_rgba(197,160,89,1)] group-hover:translate-y-[2px] group-hover:translate-x-[2px]">S</span>
              <span className="ml-1 md:ml-2">ettlr</span>
            </h1>
          </div>

          <div className="flex items-center gap-3 md:gap-5 text-navy dark:text-offwhite">
            <div className="hidden md:flex flex-col text-right mr-2 md:mr-4 border-r-[1px] border-navy/20 dark:border-offwhite/20 pr-5 transition-colors">
              <span className="text-[9px] md:text-[10px] opacity-70 uppercase tracking-widest font-mono text-navy dark:text-offwhite/80">Active Group</span>
              <span className="text-sm md:text-lg font-heading font-semibold text-gold dark:text-bronze tracking-wide mt-0.5">Hostel Block B</span>
            </div>
            
            <button 
              onClick={toggleTheme}
              className="p-2 md:p-2.5 border-[1px] border-navy/30 dark:border-offwhite/30 rounded-0 hover:bg-gold dark:hover:bg-bronze hover:border-gold dark:border-bronze hover:text-navy dark:hover:text-obsidian transition-all duration-300 outline-none cursor-pointer text-navy dark:text-offwhite hover:-translate-y-1 hover:shadow-[0_4px_15px_rgba(197,160,89,0.3)] active:scale-95 group"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={20} className="transition-transform duration-500 hover:rotate-90" /> : <Moon size={20} className="transition-transform duration-500 hover:-rotate-12" />}
            </button>

            <button 
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-2 md:p-2.5 border-[1px] border-navy/30 dark:border-offwhite/30 rounded-0 hover:bg-gold dark:hover:bg-bronze hover:border-gold dark:border-bronze hover:text-navy dark:hover:text-obsidian transition-all duration-300 outline-none cursor-pointer text-navy dark:text-offwhite hover:-translate-y-1 hover:shadow-[0_4px_15px_rgba(197,160,89,0.3)] active:scale-95 group"
            >
              {menuOpen ? <X size={22} className="transition-transform duration-500 group-hover:rotate-90" /> : <Menu size={22} className="transition-transform duration-300 group-hover:scale-110" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Slide-out Menu Panel strictly integrating Router Links */}
      <div className={`fixed inset-y-0 right-0 w-64 bg-navy dark:bg-[#0A0D14] text-parchment dark:text-offwhite border-l-[1px] border-gold dark:border-bronze/40 transform ${menuOpen ? 'translate-x-0' : 'translate-x-full'} transition-all duration-300 ease-in-out z-40 pt-24 px-6 shadow-[0px_0_30px_rgba(10,25,47,0.4)] dark:shadow-[0px_0_30px_rgba(0,0,0,0.8)]`}>
        <p className="font-heading text-gold dark:text-bronze mb-6 uppercase tracking-widest text-sm border-b-[1px] border-parchment/20 dark:border-offwhite/20 pb-2">Settlr Vault</p>
        <ul className="space-y-4 font-mono text-sm tracking-wide flex flex-col mt-4">
          <Link 
            to="/expenses" 
            onClick={() => setMenuOpen(false)}
            className={`cursor-pointer transition-all duration-300 hover:translate-x-2 ${location.pathname === '/expenses' || location.pathname === '/' ? 'text-gold dark:text-bronze font-bold' : 'hover:text-gold dark:hover:text-bronze opacity-80'}`}
          >
            Shared Expenses
          </Link>
          <Link 
            to="/settlements" 
            onClick={() => setMenuOpen(false)}
            className={`cursor-pointer transition-all duration-300 hover:translate-x-2 ${location.pathname === '/settlements' ? 'text-gold dark:text-bronze font-bold' : 'hover:text-gold dark:hover:text-bronze opacity-80'}`}
          >
            Settlement Plans
          </Link>
          <Link 
            to="/solver" 
            onClick={() => setMenuOpen(false)}
            className={`cursor-pointer transition-all duration-300 hover:translate-x-2 ${location.pathname === '/solver' ? 'text-gold dark:text-bronze font-bold' : 'hover:text-gold dark:hover:text-bronze opacity-80'}`}
          >
            The Truth Engine Solver
          </Link>
          <li className="hover:text-gold dark:hover:text-bronze cursor-pointer transition-all duration-300 hover:translate-x-2 opacity-60">My Groups</li>
          <li className="hover:text-gold dark:hover:text-bronze cursor-pointer transition-all duration-300 hover:translate-x-2 opacity-60">Account Settings</li>
          <li className="mt-12 pt-4 border-t-[1px] border-parchment/20 dark:border-offwhite/20 opacity-50 hover:text-red-400 hover:opacity-100 cursor-pointer transition-all duration-300 hover:translate-x-2 flex items-center gap-2">Secure Logout</li>
        </ul>
      </div>

      {/* Dismiss Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-parchment/60 dark:bg-obsidian/70 backdrop-blur-sm z-30 transition-opacity"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Main Mount */}
      <main className="container-fluid px-4 md:px-8 py-6">
        {children}
      </main>
    </div>
  );
}
