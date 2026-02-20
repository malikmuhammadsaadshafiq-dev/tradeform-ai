'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isAuth, setIsAuth] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const auth = localStorage.getItem('tradeform_auth');
    setIsAuth(!!auth);

    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-200 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="flex items-center space-x-2 group">
            <div className="w-8 h-8 bg-[#1e3a5f] rounded-lg flex items-center justify-center transition-transform group-hover:scale-105">
              <span className="text-white font-bold text-sm">TF</span>
            </div>
            <span className="text-xl font-bold text-[#1e3a5f]">TradeForm AI</span>
          </Link>

          <div className="hidden md:flex items-center space-x-8">
            <Link href="/#features" className="text-slate-600 hover:text-[#1e3a5f] font-medium transition-colors">Features</Link>
            <Link href="/pricing" className="text-slate-600 hover:text-[#1e3a5f] font-medium transition-colors">Pricing</Link>
            <Link href="/#compliance" className="text-slate-600 hover:text-[#1e3a5f] font-medium transition-colors">Compliance</Link>
            
            {isAuth ? (
              <Link 
                href="/dashboard" 
                className="bg-[#1e3a5f] text-white px-5 py-2.5 rounded-lg font-medium hover:bg-[#152a45] transition-all hover:shadow-lg"
              >
                Dashboard
              </Link>
            ) : (
              <div className="flex items-center space-x-4">
                <Link href="/auth" className="text-slate-600 hover:text-[#1e3a5f] font-medium transition-colors">Sign In</Link>
                <Link 
                  href="/auth" 
                  className="bg-[#1e3a5f] text-white px-5 py-2.5 rounded-lg font-medium hover:bg-[#152a45] transition-all hover:shadow-lg"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          <button 
            className="md:hidden p-2 rounded-md text-slate-600 hover:text-[#1e3a5f] hover:bg-slate-100 transition-colors"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 animate-fade-in">
          <div className="px-4 pt-2 pb-6 space-y-2">
            <Link href="/#features" onClick={() => setIsOpen(false)} className="block px-3 py-2 text-slate-600 hover:text-[#1e3a5f] hover:bg-slate-50 rounded-md font-medium">Features</Link>
            <Link href="/pricing" onClick={() => setIsOpen(false)} className="block px-3 py-2 text-slate-600 hover:text-[#1e3a5f] hover:bg-slate-50 rounded-md font-medium">Pricing</Link>
            <Link href="/#compliance" onClick={() => setIsOpen(false)} className="block px-3 py-2 text-slate-600 hover:text-[#1e3a5f] hover:bg-slate-50 rounded-md font-medium">Compliance</Link>
            <div className="pt-4 border-t border-slate-100 mt-4">
              {isAuth ? (
                <Link href="/dashboard" onClick={() => setIsOpen(false)} className="block px-3 py-2 bg-[#1e3a5f] text-white rounded-md text-center font-medium">Dashboard</Link>
              ) : (
                <>
                  <Link href="/auth" onClick={() => setIsOpen(false)} className="block px-3 py-2 text-slate-600 hover:text-[#1e3a5f] hover:bg-slate-50 rounded-md font-medium mb-2">Sign In</Link>
                  <Link href="/auth" onClick={() => setIsOpen(false)} className="block px-3 py-2 bg-[#1e3a5f] text-white rounded-md text-center font-medium">Get Started</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
