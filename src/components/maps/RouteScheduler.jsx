import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  AlertTriangle,
  CheckCircle2,
  Navigation,
  Download,
  Edit
} from 'lucide-react';
import { cn } from '@/lib/utils';
import ClientAllocationEditor from './ClientAllocationEditor';
import { toast } from 'sonner';

const DIAS_MAP = {
  segunda: 'Segunda',
  terca: 'Terça',
  quarta: 'Quarta',
  quinta: 'Quinta',
  sexta: 'Sexta',
  sabado: 'Sábado',
  domingo: 'Domingo'
};

const FREQ_MAP = {
  semanal: 'Semanal',
  quinzenal: 'Quinzenal',
  mensal: 'Mensal',
  bipasse: 'Bipasse'
};

export default function RouteScheduler({ clients, jornadas, selectedVendedor, onClientSelect, vendedores, onRefresh }) {
  const [editingClient, setEditingClient] = useState(null);
  // Agrupar clientes por vendedor e dia
  const clientsByVendedorDia = useMemo(() => {
    const grouped = {};
    
    clients.forEach(client => {
      if (!client.salespersonUserId || !client.diaVisita) return;
      
      const key = `${client.salespersonUserId}_${client.diaVisita}`;
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(client);
    });
    
    return grouped;
  }, [clients]);

  // Calcular viabilidade das rotas
  const routeAnalysis = useMemo(() => {
    const analysis = {};
    
    Object.keys(clientsByVendedorDia).forEach(key => {
      const [vendedorId, dia] = key.split('_');
      const clientsForDay = clientsByVendedorDia[key];
      const jornada = jornadas.find(j => j.vendedorUserId === vendedorId);
      
      if (!jornada) {
        analysis[key] = { 
          viable: false, 
          reason: 'Sem jornada cadastrada',
          horasDisponiveis: 0,
          horasNecessarias: 0
        };
        return;
      }
      
      const horasDisponiveis = jornada.jornadaSemanal[dia] || 0;
      const tempoVisita = jornada.tempoMedioVisita || 30;
      
      // Tempo de visita + estimativa de deslocamento (10 min entre clientes)
      const horasNecessarias = (clientsForDay.length * (tempoVisita + 10)) / 60;
      
      analysis[key] = {
        viable: horasNecessarias <= horasDisponiveis,
        horasDisponiveis,
        horasNecessarias: parseFloat(horasNecessarias.toFixed(2)),
        clientCount: clientsForDay.length,
        vendedorNome: clientsForDay[0]?.salespersonName || 'Vendedor',
        tempoVisita
      };
    });
    
    return analysis;
  }, [clientsByVendedorDia, jornadas]);

  // Filtrar por vendedor selecionado
  const filteredKeys = Object.keys(clientsByVendedorDia).filter(key => {
    if (!selectedVendedor) return true;
    return key.startsWith(selectedVendedor);
  });

  // Resumo geral
  const summary = useMemo(() => {
    const totalClients = clients.filter(c => c.diaVisita && c.salespersonUserId).length;
    const totalVendedores = new Set(clients.map(c => c.salespersonUserId).filter(Boolean)).size;
    const viableRoutes = Object.values(routeAnalysis).filter(a => a.viable).length;
    const problematicRoutes = Object.values(routeAnalysis).filter(a => !a.viable).length;
    
    return {
      totalClients,
      totalVendedores,
      viableRoutes,
      problematicRoutes
    };
  }, [clients, routeAnalysis]);

  // Exportar otimização para CSV
  const handleExportCSV = () => {
    const csvData = [];
    csvData.push(['Codigo_PDV', 'Nome_PDV', 'Codigo_Vendedor', 'Nome_Vendedor', 'Dia_Visita_Otimizado', 'Frequencia_Visita', 'Status_Rota']);

    Object.keys(clientsByVendedorDia).forEach(key => {
      const [vendedorId, dia] = key.split('_');
      const clientsForRoute = clientsByVendedorDia[key];
      const analysis = routeAnalysis[key];
      const statusRota = analysis.viable ? 'Viavel' : 'Atencao';

      clientsForRoute.forEach(client => {
        const vendedor = vendedores?.find(v => v.id === vendedorId);
        csvData.push([
          client.codeERP || '',
          client.fantasyName || '',
          vendedor?.email || vendedorId,
          client.salespersonName || '',
          dia,
          client.frequenciaVisita || '',
          statusRota
        ]);
      });
    });

    const csvString = csvData.map(row => row.join(',')).join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `otimizacao_rotas_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('CSV exportado com sucesso!');
  };

  return (
    <div className="space-y-4">
      {/* Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Clientes</p>
                <p className="text-2xl font-bold">{summary.totalClients}</p>
              </div>
              <MapPin className="w-8 h-8 text-purple-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Vendedores</p>
                <p className="text-2xl font-bold">{summary.totalVendedores}</p>
              </div>
              <User className="w-8 h-8 text-blue-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Rotas Viáveis</p>
                <p className="text-2xl font-bold text-green-600">{summary.viableRoutes}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Alertas</p>
                <p className="text-2xl font-bold text-amber-600">{summary.problematicRoutes}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-amber-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Rotas por Dia/Vendedor */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="w-5 h-5" />
              Planejamento de Rotas
            </CardTitle>
            <Button onClick={handleExportCSV} size="sm" variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px]">
            <div className="space-y-3">
              {filteredKeys.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Calendar className="w-12 h-12 mx-auto mb-2 opacity-20" />
                  <p>Nenhuma rota planejada</p>
                  <p className="text-xs mt-1">Configure dias de visita nos clientes</p>
                </div>
              ) : (
                filteredKeys.map(key => {
                  const [vendedorId, dia] = key.split('_');
                  const clientsForRoute = clientsByVendedorDia[key];
                  const analysis = routeAnalysis[key];
                  
                  return (
                    <Card key={key} className={cn(
                      "border-l-4",
                      analysis.viable ? "border-l-green-500" : "border-l-red-500"
                    )}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-slate-800">
                              {DIAS_MAP[dia]} - {analysis.vendedorNome}
                            </h4>
                            <p className="text-sm text-slate-500 mt-1">
                              {clientsForRoute.length} cliente(s) planejado(s)
                            </p>
                          </div>
                          <Badge variant={analysis.viable ? "default" : "destructive"}>
                            {analysis.viable ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Viável
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Atenção
                              </>
                            )}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-3 p-3 bg-slate-50 rounded">
                          <div>
                            <p className="text-xs text-slate-500">Horas Disponíveis</p>
                            <p className="text-lg font-bold text-green-600">
                              {analysis.horasDisponiveis}h
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Horas Necessárias</p>
                            <p className={cn(
                              "text-lg font-bold",
                              analysis.viable ? "text-slate-700" : "text-red-600"
                            )}>
                              {analysis.horasNecessarias}h
                            </p>
                          </div>
                        </div>

                        {!analysis.viable && (
                          <div className="bg-red-50 border border-red-200 rounded p-2 mb-3">
                            <p className="text-xs text-red-700 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              {analysis.reason || 'Tempo insuficiente para completar todas as visitas'}
                            </p>
                          </div>
                        )}

                        <div className="space-y-1">
                          {clientsForRoute.slice(0, 3).map(client => (
                            <div 
                              key={client.id}
                              className="text-xs text-slate-600 flex items-center justify-between hover:bg-slate-50 p-1 rounded group"
                            >
                              <div className="flex items-center gap-2 flex-1 cursor-pointer" onClick={() => onClientSelect?.(client)}>
                                <MapPin className="w-3 h-3" />
                                <span>{client.fantasyName}</span>
                                {client.frequenciaVisita && (
                                  <Badge variant="outline" className="text-[10px] py-0">
                                    {FREQ_MAP[client.frequenciaVisita]}
                                  </Badge>
                                )}
                              </div>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 opacity-0 group-hover:opacity-100"
                                onClick={() => setEditingClient(client)}
                              >
                                <Edit className="w-3 h-3" />
                              </Button>
                            </div>
                          ))}
                          {clientsForRoute.length > 3 && (
                            <p className="text-xs text-slate-400 ml-5">
                              +{clientsForRoute.length - 3} cliente(s)
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Modal de edição */}
      <ClientAllocationEditor
        isOpen={!!editingClient}
        onClose={() => setEditingClient(null)}
        client={editingClient}
        vendedores={vendedores || []}
        onUpdate={onRefresh}
      />
    </div>
  );
}