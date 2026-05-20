import React from 'react';
import { Button } from '@/components/ui/button';
import { Settings2, Plus, RefreshCw } from 'lucide-react';
import DashboardExporter from './DashboardExporter';

export default function DashboardToolbar({ 
  onCustomize,
  onAddChart,
  onRefresh,
  exportSelector,
  exportFileName,
  exportTitle,
  isRefreshing = false,
  showAddChart = true
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {onRefresh && (
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={isRefreshing}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      )}
      
      {showAddChart && onAddChart && (
        <Button variant="outline" size="sm" onClick={onAddChart}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Gráfico
        </Button>
      )}
      
      {onCustomize && (
        <Button variant="outline" size="sm" onClick={onCustomize}>
          <Settings2 className="w-4 h-4 mr-2" />
          Personalizar
        </Button>
      )}
      
      {exportSelector && (
        <DashboardExporter
          targetSelector={exportSelector}
          fileName={exportFileName}
          title={exportTitle}
        />
      )}
    </div>
  );
}