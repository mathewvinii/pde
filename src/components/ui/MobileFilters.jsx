import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Filter, X, Trash2 } from 'lucide-react';

export default function MobileFilters({ 
  children, 
  activeFiltersCount = 0, 
  activeFilters = [], 
  onClearAll,
  onApply,
  title = "Filtros"
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleApply = () => {
    if (onApply) onApply();
    setIsOpen(false);
  };

  const handleClearAll = () => {
    if (onClearAll) onClearAll();
    setIsOpen(false);
  };

  return (
    <div className="md:hidden">
      {/* Botão Compacto de Filtros */}
      <div className="flex items-center gap-2 mb-4">
        <Button
          variant="outline"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 bg-white shadow-sm border border-purple-200 hover:bg-purple-50"
        >
          <Filter className="w-4 h-4 text-purple-600" />
          <span className="text-slate-700">{title}</span>
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-1 bg-purple-100 text-purple-700">
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Chips de Filtros Ativos */}
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {activeFilters.map((filter, index) => (
            <Badge key={index} variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
              {filter.label}: {filter.value}
            </Badge>
          ))}
        </div>
      )}

      {/* Modal de Filtros */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[95vw] max-h-[80vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-800">
              <Filter className="w-5 h-5 text-purple-600" />
              {title}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {children}
          </div>

          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={handleClearAll} className="flex-1 border-slate-300">
              <Trash2 className="w-4 h-4 mr-2" />
              Limpar
            </Button>
            <Button onClick={handleApply} className="flex-1 bg-purple-600 hover:bg-purple-700">
              Aplicar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}