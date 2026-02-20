'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  FileText, 
  Archive, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  AlertCircle,
  RefreshCw,
  Upload,
  Shield
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Documents', href: '/dashboard/documents', icon: FileText },
  { name: 'Upload', href: '/dashboard/upload', icon: Upload },
  { name: 'Exceptions', href: '/dashboard/exceptions', icon: AlertCircle, badge: '2' },
  { name: 'Compliance', href: '/dashboard/compliance', icon: Shield },
  { name: 'Sync Status', href: '/dashboard/sync', icon: RefreshCw },
  { name: 'Archive', href: '/dashboard/archive', icon: Archive },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings },
];

export default function DashboardSidebar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState({ name: '', email: '', role: '' });
  const pathname = usePathname();

  useEffect(() => {
    const auth = localStorage.getItem('tradeform_auth');
    if (auth) {
      const parsed = JSON.parse(auth);
      setUser({
        name: parsed.name || 'John Doe',
        email: parsed.email || 'john@company.com',
        role: parsed.role || 'Accountant'
      });
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('tradeform_auth');
    window.location.href = '/';
  };

  return (
    <>
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-[#1e3a5f] rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">TF</span>
          </div>
          <span className="text-lg font-bold text-[#1e3a5f]">TradeForm</span>
        </Link>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-md text-slate-600 hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      <div className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-50 border-r border-slate-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:h-screen ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="hidden lg:flex items-center h-16 px-6 border-b border-slate-200">
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-[#1e3a5f] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">TF</span>
            </div>
            <span className="text-lg font-bold text-[#1e3a5f]">TradeForm</span>
          </Link>
        </div>

        <div className="flex flex-col h-full pt-16 lg:pt-0">
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive 
                      ? 'bg-[#1e3a5f] text-white shadow-md shadow-[#1e3a5f]/20' 
                      : 'text-slate-600 hover:bg-white hover:shadow-sm hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center">
                    <item.icon className={`mr-3 h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    {item.name}
                  </div>
                  {item.badge && (
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-white text-[#1e3a5f]' : 'bg-red-100 text-red-600'}`}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 bg-slate-50">
            <div className="flex items-center px-4 py-3 mb-3 bg-white rounded-xl border border-slate-200">
              <div className="w-10 h-10 rounded-full bg-[#1e3a5f] flex items-center justify-center text-white font-bold text-sm">
                {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              <div className="ml-3 overflow-hidden">
                <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center px-4 py-2.5 text-sm font-medium text-slate-600 rounded-xl hover:bg-white hover:shadow-sm hover:text-red-600 transition-all duration-200"
            >
              <LogOut className="mr-3 h-5 w-5 text-slate-400" />
              Sign out
            </button>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/50 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
}
