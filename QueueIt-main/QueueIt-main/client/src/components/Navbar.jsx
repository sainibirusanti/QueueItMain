import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Users,
  Compass,
  Ticket,
  LayoutDashboard,
  BarChart3,
  ShieldAlert,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  UserCircle,
  Sparkles,
  Radio
} from 'lucide-react';

export const Navbar = () => {
  const { user, role, logout, quickSwitchRole, activeTicket } = useAuth();
  const [theme, setTheme] = useState(localStorage.getItem('queueit_theme') || 'dark');
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('queueit_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleRoleSelect = async (newRole) => {
    await quickSwitchRole(newRole);
    setRoleDropdownOpen(false);
    if (newRole === 'admin') navigate('/admin');
    else if (newRole === 'superadmin') navigate('/superadmin');
    else navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-slate-950/80 backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 group-hover:scale-105 transition-transform">
            <Radio size={22} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-black text-xl tracking-tight text-white font-['Outfit']">
              <span>Queue<span className="text-indigo-400">It</span></span>
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded-full border border-indigo-500/30 font-medium">
                Live
              </span>
            </div>
          </div>
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              location.pathname === '/' ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Compass size={16} /> Explore Venues
          </Link>

          <Link
            to="/history"
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              location.pathname === '/history' ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Ticket size={16} /> My Activity
          </Link>

          {(role === 'admin' || role === 'superadmin') && (
            <Link
              to="/admin"
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                location.pathname === '/admin' ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40' : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <LayoutDashboard size={16} /> Admin Console
            </Link>
          )}

          {(role === 'admin' || role === 'superadmin') && (
            <Link
              to="/analytics"
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                location.pathname === '/analytics' ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <BarChart3 size={16} /> Analytics
            </Link>
          )}

          {(role === 'admin' || role === 'superadmin') && (
            <Link
              to="/superadmin"
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                location.pathname === '/superadmin' || location.pathname === '/venues/manage'
                  ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldAlert size={16} /> Venues Hub
            </Link>
          )}
        </nav>

        {/* Right Section: Active Ticket Badge + Role Switcher + Theme */}
        <div className="flex items-center gap-2.5">
          
          {/* Active Ticket Pill */}
          {activeTicket && activeTicket.status === 'waiting' && (
            <Link
              to={`/ticket/${activeTicket.queueId}`}
              className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 text-amber-300 rounded-full text-xs font-bold hover:scale-105 transition shadow-sm animate-pulse"
            >
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              <span>Token {activeTicket.displayToken}</span>
              <span className="hidden sm:inline opacity-80 font-normal">
                (#{activeTicket.position || 1} in line)
              </span>
            </Link>
          )}

          {activeTicket && activeTicket.status === 'serving' && (
            <Link
              to={`/ticket/${activeTicket.queueId}`}
              className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/30 border border-emerald-400 text-emerald-200 rounded-full text-xs font-bold hover:scale-105 transition shadow-lg shadow-emerald-500/20 animate-bounce"
            >
              <Sparkles size={14} className="text-emerald-300" />
              <span>YOUR TURN: {activeTicket.displayToken}</span>
            </Link>
          )}

          {/* 1-Click Role Switcher Demo Dropdown */}
          <div className="relative">
            <button
              onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition"
              title="Switch demo persona for testing"
            >
              <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
              <span className="capitalize">{role === 'user' ? 'Guest / Student' : role === 'admin' ? 'Cafe Admin' : role}</span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>

            {roleDropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 glass-panel p-2 shadow-2xl z-50 animate-scale-up border-indigo-500/40">
                <div className="px-2 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Switch Persona (1-Click)
                </div>
                <button
                  onClick={() => handleRoleSelect('user')}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                    role === 'user' ? 'bg-indigo-600 text-white' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span>Student (Alex Chen)</span>
                  <span className="text-[10px] opacity-75">User</span>
                </button>
                <button
                  onClick={() => handleRoleSelect('admin')}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                    role === 'admin' ? 'bg-indigo-600 text-white' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span>Cafe Admin (Chef Gordon)</span>
                  <span className="text-[10px] opacity-75">Admin</span>
                </button>
                <button
                  onClick={() => handleRoleSelect('superadmin')}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                    role === 'superadmin' ? 'bg-indigo-600 text-white' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span>Super Admin (Sarah Connor)</span>
                  <span className="text-[10px] opacity-75">SuperAdmin</span>
                </button>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition"
            title="Toggle Dark / Light Theme"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
