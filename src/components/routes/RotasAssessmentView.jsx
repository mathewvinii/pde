import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle, AlertCircle, Users, Target, TrendingUp, Pencil, Trash2 } from 'lucide-react'; // Added Trash2
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const RotasAssessmentView = ({ rotasAssessment = [], evaluations = [], onEdit, onDelete, isAdmin, startDate, endDate, getDisplayName }) => {
  const displayName = (name) => (getDisplayName ? getDisplayName(name) : name) || name;
  // Calcular dados das rotas assessment
  const rotasData = useMemo(() => {
    return rotasAssessment.map(rota => {
      // Filtrar avaliações do avaliador e formulário específicos para o mês de referência
      const avaliacoesRelevantes = evaluations.filter(e => {
        if (e.evaluatorName !== rota.avaliadorNome || e.formTitle !== rota.formularioTitulo) {
          return false;
        }
        
        const evalDate = new Date(e.evaluationDate);

        // Se há filtros de data na UI, usá-los prioritariamente
        if (startDate || endDate) {
          if (startDate && evalDate < new Date(startDate)) return false;
          if (endDate && evalDate > new Date(endDate)) return false;
          return true;
        }

        // Caso contrário, usar a lógica do mês de referência da rota
        if (rota.mesReferencia === 'all-months') {
          return true;
        }
        
        const [year, month] = rota.mesReferencia.split('-');
        return evalDate.getFullYear() === parseInt(year) && 
               evalDate.getMonth() === parseInt(month) - 1;
      });

      const quantidadeRealizada = avaliacoesRelevantes.length;
      const percentualGeral = ((quantidadeRealizada / rota.quantidadeRotasMensais) * 100).toFixed(1);

      // Calcular performance por vendedor obrigatório
      const vendedoresPerformance = rota.vendedoresObrigatorios?.map(vendedor => {
        const avaliacoesVendedor = avaliacoesRelevantes.filter(e => 
          e.salespersonName === vendedor.vendedorNome
        );
        const realizadas = avaliacoesVendedor.length;
        const percentual = ((realizadas / vendedor.quantidadeMinima) * 100).toFixed(1);
        
        return {
          ...vendedor,
          realizadas,
          percentual: parseFloat(percentual),
          status: realizadas >= vendedor.quantidadeMinima ? 'completo' : 'pendente'
        };
      }) || [];

      return {
        ...rota,
        quantidadeRealizada,
        percentualGeral: parseFloat(percentualGeral),
        statusGeral: quantidadeRealizada >= rota.quantidadeRotasMensais ? 'completo' : 'pendente',
        vendedoresPerformance
      };
    });
  }, [rotasAssessment, evaluations]);

  // Separar rotas com e sem vendedores obrigatórios
  const rotasComVendedores = rotasData.filter(rota => rota.vendedoresObrigatorios?.length > 0);
  const rotasSemVendedores = rotasData.filter(rota => !rota.vendedoresObrigatorios?.length);

  const formatMesReferencia = (mes) => {
    if (mes === 'all-months') {
      return 'Repete Mensalmente';
    }
    try {
      const [year, month] = mes.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, 1); 
      return format(date, 'MMMM yyyy', { locale: ptBR }).replace(/^\w/, (c) => c.toUpperCase());
    } catch {
      return mes;
    }
  };

  const RotaCard = ({ rota, showVendedores = false }) => (
    <div className="mb-3 w-full">
      <Card className="w-full hover:shadow-md transition-shadow overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex justify-between items-start w-full">
            <div className="flex-1 min-w-0 pr-3 overflow-hidden">
              <CardTitle className="text-sm font-medium text-slate-700 truncate w-full">
                {rota.evaluatorNickname || displayName(rota.avaliadorNome)}
              </CardTitle>
              <p className="text-xs text-slate-500 mt-1 truncate w-full">
                {rota.formularioTitulo}
              </p>
              <Badge variant="outline" className="mt-2 text-xs max-w-full truncate">
                {formatMesReferencia(rota.mesReferencia)}
              </Badge>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {isAdmin && (
                <>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onEdit(rota)}>
                    <Pencil className="w-3 h-3 text-slate-500" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onDelete(rota)}>
                    <Trash2 className="w-3 h-3 text-red-500" />
                  </Button>
                </>
              )}
              <div className="text-right flex-shrink-0">
                <div className={`flex items-center gap-1 text-xs ${
                  rota.statusGeral === 'completo' ? 'text-green-600' : 'text-orange-600'
                }`}>
                  {rota.statusGeral === 'completo' ? 
                    <CheckCircle className="w-3 h-3" /> : 
                    <AlertCircle className="w-3 h-3" />
                  }
                  <span className="font-medium text-xs">
                    {rota.quantidadeRealizada}/{rota.quantidadeRotasMensais}
                  </span>
                </div>
                <p className="text-xs text-slate-500 whitespace-nowrap">rotas</p>
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0 w-full overflow-hidden">
          <div className="space-y-3 w-full">
            <div className="w-full">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-slate-600">Progresso</span>
                <span className="text-xs font-medium">{rota.percentualGeral}%</span>
              </div>
              <Progress 
                value={rota.percentualGeral} 
                className="h-2 w-full"
                indicatorClassName={rota.statusGeral === 'completo' ? 'bg-green-500' : 'bg-orange-500'}
              />
            </div>

            {showVendedores && rota.vendedoresPerformance?.length > 0 && (
              <div className="border-t pt-3 w-full overflow-hidden">
                <h4 className="text-xs font-medium text-slate-700 mb-2 flex items-center gap-1">
                  <Users className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">Vendedores</span>
                </h4>
                <div className="space-y-2 w-full">
                  {rota.vendedoresPerformance.map((vendedor, index) => (
                    <div key={index} className="bg-slate-50 p-2 rounded text-xs w-full overflow-hidden">
                      <div className="flex justify-between items-center mb-1 w-full">
                        <span className="font-medium text-slate-700 truncate flex-1 min-w-0 pr-2">
                          {displayName(vendedor.vendedorNome)}
                        </span>
                        <div className={`flex items-center gap-1 flex-shrink-0 ${
                          vendedor.status === 'completo' ? 'text-green-600' : 'text-orange-600'
                        }`}>
                          {vendedor.status === 'completo' ? 
                            <CheckCircle className="w-3 h-3" /> : 
                            <AlertCircle className="w-3 h-3" />
                          }
                          <span className="text-xs whitespace-nowrap">
                            {vendedor.realizadas}/{vendedor.quantidadeMinima}
                          </span>
                        </div>
                      </div>
                      <Progress 
                        value={vendedor.percentual} 
                        className="h-1.5 w-full"
                        indicatorClassName={vendedor.status === 'completo' ? 'bg-green-500' : 'bg-orange-500'}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  if (rotasData.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-slate-400">
          <Target className="w-16 h-16 mx-auto mb-4" />
          <p className="text-sm">Nenhuma Rota Assessment cadastrada</p>
          <p className="text-xs mt-1">Use o botão "Cadastrar Rotas Assessment" para começar</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full w-full">
        {/* Rotas SEM vendedores obrigatórios */}
        <div className="w-full min-w-0 overflow-hidden">
          <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2 truncate">
            <TrendingUp className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <span className="truncate">Rotas Gerais ({rotasSemVendedores.length})</span>
          </h4>
          <ScrollArea className="h-[calc(100%-40px)] w-full">
            <div className="pr-2 w-full">
              {rotasSemVendedores.length > 0 ? (
                rotasSemVendedores.map((rota, index) => (
                  <RotaCard key={index} rota={rota} showVendedores={false} />
                ))
              ) : (
                <div className="text-center text-slate-400 py-8">
                  <p className="text-xs">Nenhuma rota geral encontrada</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Rotas COM vendedores obrigatórios */}
        <div className="w-full min-w-0 overflow-hidden">
          <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2 truncate">
            <Users className="w-4 h-4 text-purple-500 flex-shrink-0" />
            <span className="truncate">Rotas com Vendedores ({rotasComVendedores.length})</span>
          </h4>
          <ScrollArea className="h-[calc(100%-40px)] w-full">
            <div className="pr-2 w-full">
              {rotasComVendedores.length > 0 ? (
                rotasComVendedores.map((rota, index) => (
                  <RotaCard key={index} rota={rota} showVendedores={true} />
                ))
              ) : (
                <div className="text-center text-slate-400 py-8">
                  <p className="text-xs">Nenhuma rota com vendedores encontrada</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
};

export default RotasAssessmentView;