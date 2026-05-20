import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Search, Command } from 'lucide-react';
import GlobalSearch from './GlobalSearch';

export default function GlobalSearchTrigger({ variant = 'default' }) {
  const [isOpen, setIsOpen] = useState(false);

  // Atalho de teclado Cmd/Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (variant === 'icon') {
    return (
      <>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(true)}
          className="text-slate-500 hover:text-slate-700"
        >
          <Search className="w-5 h-5" />
        </Button>
        <GlobalSearch isOpen={isOpen} onClose={() => setIsOpen(false)} />
      </>
    );
  }

  if (variant === 'compact') {
    return (
      <>
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          <Search className="w-4 h-4" />
          <span>Buscar...</span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-white border rounded text-[10px] text-slate-400">
            <Command className="w-2.5 h-2.5" />K
          </kbd>
        </button>
        <GlobalSearch isOpen={isOpen} onClose={() => setIsOpen(false)} />
      </>
    );
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-3 w-full max-w-md px-4 py-2.5 text-slate-500 bg-white border border-slate-200 hover:border-slate-300 rounded-xl shadow-sm transition-all hover:shadow"
      >
        <Search className="w-5 h-5 text-slate-400" />
        <span className="flex-1 text-left">Buscar em todo o sistema...</span>
        <kbd className="hidden md:inline-flex items-center gap-1 px-2 py-1 bg-slate-100 border rounded-md text-xs text-slate-400">
          <Command className="w-3 h-3" />K
        </kbd>
      </button>
      <GlobalSearch isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}