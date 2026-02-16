'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { MenuIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { ActivityIndicator } from './ActivityIndicator';

interface NavbarProps {
  stats?: {
    activeAgents: number;
    totalTokens: number;
  };
  children?: React.ReactNode;
}

export function Navbar({ stats, children }: NavbarProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const links = [
    { href: '/', label: 'Dashboard' },
    { href: '/tasks', label: 'Tasks' },
    { href: '/conversations', label: 'Archives' },
    { href: '/memory', label: 'Memory' },
    { href: '/skills', label: 'Skills' },
    { href: '/config', label: 'Config' },
    { href: '/logs', label: 'Logs' },
  ];

  return (
    <header className="border-b border-zinc-800/50 relative bg-zinc-950/80 backdrop-blur supports-[backdrop-filter]:bg-zinc-950/60 sticky top-0 z-50">
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-500/60 via-emerald-400/40 to-emerald-500/60" />
      <div className="mx-auto max-w-[1800px] flex items-center justify-between px-4 sm:px-6 py-4">
        <div className="flex items-center gap-4 sm:gap-8">
          <Link href="/" className="flex items-center gap-2">
            <h1 className="text-lg sm:xl font-semibold tracking-tight text-zinc-100 hover:text-emerald-400 transition-colors">
              Jean-Claude Monitor
            </h1>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                  pathname === link.href
                    ? "text-emerald-400 bg-emerald-950/30"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          {/* Activity indicator - always visible */}
          <ActivityIndicator />
          
          <div className="hidden sm:block">
            {children}
          </div>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-lg transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <XIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && (
        <div className="md:hidden border-b border-zinc-800 bg-zinc-950 animate-in slide-in-from-top-2 duration-200">
          <nav className="flex flex-col p-4 gap-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMenuOpen(false)}
                className={cn(
                  "px-4 py-3 text-base font-medium rounded-lg transition-colors",
                  pathname === link.href
                    ? "text-emerald-400 bg-emerald-950/30"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-zinc-900 mt-2">
               {children}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
