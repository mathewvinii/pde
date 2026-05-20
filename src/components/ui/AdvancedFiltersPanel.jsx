import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * AdvancedFiltersPanel – padrão de filtros primários + avançados.
 *
 * Props:
 *  primaryFilters   – ReactNode — filtros sempre visíveis (3–4)
 *  advancedFilters  – ReactNode — filtros ocultos por padrão
 *  activeCount      – número de filtros avançados ativos (mostra badge)
 *  onClear          – callback para limpar todos os filtros
 *  className        – classes extras
 */
export default function AdvancedFiltersPanel({
  primaryFilters,
  advancedFilters,
  activeCount = 0,
  onClear,
  className,
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn('space-y-3', className)}>
      {/* ── Linha principal: filtros primários + botão avançados ── */}
      <div className="flex flex-wrap items-end gap-3">
        {primaryFilters}

        {advancedFilters && (
          <div className="flex items-center gap-2 ml-auto flex-shrink-0">
            {activeCount > 0 && onClear && (
              <button
                type="button"
                onClick={onClear}
                className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-1 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Limpar filtros
              </button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen(o => !o)}
              className={cn(
                'gap-2 h-9 border-slate-300 text-slate-600 hover:border-purple-400 hover:text-purple-700 transition-colors',
                open && 'bg-purple-50 border-purple-400 text-purple-700'
              )}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filtros Avançados
              {activeCount > 0 && (
                <span className="bg-purple-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {activeCount}
                </span>
              )}
              <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', open && 'rotate-180')} />
            </Button>
          </div>
        )}
      </div>

      {/* ── Área de filtros avançados com animação ── */}
      <AnimatePresence initial={false}>
        {open && advancedFilters && (
          <motion.div
            key="advanced"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="pt-1 pb-2 border-t border-slate-200">
              <div className="flex flex-wrap gap-3 pt-3">
                {advancedFilters}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}