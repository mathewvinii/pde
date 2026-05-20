import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { RotaAssessment } from '@/entities/RotaAssessment';
import { Evaluation } from '@/entities/Evaluation';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, Calendar, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

// Gera lista dos últimos 12 meses para o seletor
const generateMonthOptions = () => {
  const options = [];
  const currentDate = new Date();
  
  for (let i = 0; i < 12; i++) {
    const monthDate = subMonths(currentDate, i);
    options.push({
      value: format(monthDate, 'yyyy-MM'),
      label: format(monthDate, 'MMMM yyyy', { locale: ptBR }).replace(/^\w/, (c) => c.toUpperCase()),
      date: monthDate
    });
  }
  
  return options;
};

export default function RotasAssessmentSummaryCard({ user, hasPermission }) {
  const [loading, setLoading] = useState(true);
  const [rotasData, setRotasData] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  
  const monthOptions = useMemo(() => generateMonthOptions(), []);

  const fetchData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // 1. Buscar as regras de rotas do usuário (avaliador)
      const rotas = await RotaAssessment.filter({ avaliadorId: user.id, status: 'ativo' });
      
      if (rotas.length === 0) {
        setRotasData([]);
        setLoading(false);
        return;
      }
      
      // 2. Buscar avaliações tanto criadas pelo usuário quanto onde ele é o avaliador
      const [createdByUser, evaluatedByUser] = await Promise.all([
        Evaluation.filter({ created_by: user.email }),
        Evaluation.filter({ evaluatorName: user.full_name })
      ]);
      
      // Combinar e remover duplicatas (usando Map com ID para garantir unicidade)
      const userEvaluationsMap = new Map();
      [...createdByUser, ...evaluatedByUser].forEach(evaluation => {
        userEvaluationsMap.set(evaluation.id, evaluation);
      });
      const userEvaluations = Array.from(userEvaluationsMap.values());

      // 3. Filtrar as regras de rotas que se aplicam ao mês selecionado
      const activeRotasForMonth = rotas.filter(rota => 
        rota.mesReferencia === selectedMonth || 
        rota.mesReferencia === 'all-months' ||
        !rota.mesReferencia
      );

      // 4. Filtrar as avaliações do usuário pelo mês selecionado
      const [selectedYear, selectedMonthNum] = selectedMonth.split('-').map(Number);
      const monthFilteredEvaluations = userEvaluations.filter(evaluation => {
        if (!evaluation.evaluationDate) return false;
        const evalDate = parseISO(evaluation.evaluationDate);
        return evalDate.getFullYear() === selectedYear && (evalDate.getMonth() + 1) === selectedMonthNum;
      });

      // 5. Processar dados para cada rota assessment
      const formDataMap = new Map();
      activeRotasForMonth.forEach(rota => {
        if (!formDataMap.has(rota.formularioId)) {
          formDataMap.set(rota.formularioId, {
            formTitle: rota.formularioTitulo,
            totalTarget: 0,
            hasVendedores: false,
            vendedores: []
          });
        }
        const formData = formDataMap.get(rota.formularioId);
        formData.totalTarget += rota.quantidadeRotasMensais;
        if (rota.vendedoresObrigatorios && rota.vendedoresObrigatorios.length > 0) {
          formData.hasVendedores = true;
          formData.vendedores.push(...rota.vendedoresObrigatorios);
        }
      });

      // 6. Calcular progressos
      const rotasDataResult = Array.from(formDataMap.entries()).map(([formId, formData]) => {
        // Agora, usamos as avaliações JÁ FILTRADAS POR USUÁRIO E MÊS.
        const formEvaluations = monthFilteredEvaluations.filter(e => 
          e.formId === formId || e.formTitle === formData.formTitle
        );
        
        const totalRealized = formEvaluations.length;
        const percentage = formData.totalTarget > 0 ? Math.round((totalRealized / formData.totalTarget) * 100) : 0;

        let vendedoresProgress = [];
        if (formData.hasVendedores) {
          const vendedoresMap = {};
          formData.vendedores.forEach(vendedor => {
            if (!vendedoresMap[vendedor.vendedorId]) {
              vendedoresMap[vendedor.vendedorId] = { name: vendedor.vendedorNome, target: 0, realized: 0 };
            }
            vendedoresMap[vendedor.vendedorId].target += vendedor.quantidadeMinima;
          });
          
          Object.keys(vendedoresMap).forEach(vendedorId => {
            const vendedorName = vendedoresMap[vendedorId].name;
            // O filtro agora é feito sobre as avaliações do usuário logado
            const vendedorEvaluations = formEvaluations.filter(e => 
              e.salespersonUserId === vendedorId || e.salespersonName === vendedorName
            );
            vendedoresMap[vendedorId].realized = vendedorEvaluations.length;
          });
          
          vendedoresProgress = Object.values(vendedoresMap).map(v => ({
            ...v,
            percentage: v.target > 0 ? Math.round((v.realized / v.target) * 100) : 0
          }));
        }

        return {
          formId,
          formTitle: formData.formTitle,
          target: formData.totalTarget,
          realized: totalRealized,
          percentage,
          hasVendedores: formData.hasVendedores,
          vendedoresProgress
        };
      });

      setRotasData(rotasDataResult);

    } catch (error) {
      console.error("Erro ao buscar dados de acompanhamento de rotas:", error);
      setRotasData([]);
    } finally {
      setLoading(false);
    }
  }, [user, hasPermission, selectedMonth]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Esconde o card apenas se não há dados após o carregamento
  if (!loading && rotasData.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl overflow-hidden" style={{ border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      {/* Cabeçalho */}
      <Link to={createPageUrl('DashboardRotasDiversas')} className="block">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div className="flex items-center gap-2">
            <div className="w-0.5 h-5 rounded-full" style={{ background: '#2563EB' }} />
            <TrendingUp className="w-4 h-4" style={{ color: '#2563EB' }} />
            <span className="text-[13px] font-bold" style={{ color: '#111827' }}>Acompanhamento de Rotas</span>
          </div>
          <ChevronRight className="w-4 h-4" style={{ color: '#D1D5DB' }} />
        </div>
      </Link>

      <div className="px-4 pb-4">
        {/* Seletor de Mês */}
        <div className="mb-4" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-full h-9 text-sm rounded-xl" style={{ background: '#F9FAFB', borderColor: '#E5E7EB' }}>
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-1/2 rounded-lg" />
            <Skeleton className="h-3 w-full rounded-lg" />
            <Skeleton className="h-5 w-3/4 rounded-lg" />
          </div>
        ) : (
          <div className="space-y-4">
            {rotasData.map((form, index) => (
              <div key={form.formId} className={index > 0 ? "pt-4 border-t" : ""} style={index > 0 ? { borderColor: '#F3F4F6' } : {}}>
                <p className="text-sm font-semibold text-slate-800 mb-2">{form.formTitle}</p>
                <div className="flex justify-between items-baseline mb-1">
                  <span className="text-xs text-slate-500">Progresso Geral</span>
                  <span className="text-sm font-bold text-slate-700">
                    {form.realized}
                    <span className="text-xs font-normal text-slate-500"> / {form.target}</span>
                  </span>
                </div>
                <Progress value={form.percentage} className="h-2" />
                <p className="text-right text-xs font-bold mt-1" style={{ color: '#2563EB' }}>{form.percentage}%</p>

                {form.hasVendedores && form.vendedoresProgress.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <p className="text-xs text-slate-500 font-medium">Por Vendedor</p>
                    {form.vendedoresProgress.map((vendedor, vIndex) => {
                       const pct = vendedor.target > 0 ? Math.round((vendedor.realized / vendedor.target) * 100) : 0;
                       return (
                         <div key={vIndex} className="flex items-center gap-2 text-xs">
                           <span className="w-20 truncate text-slate-600 font-medium" title={vendedor.name}>{vendedor.name}</span>
                          <div className="flex-1">
                            <Progress value={pct} className="h-1.5" />
                          </div>
                          <span className="w-12 text-right font-semibold text-slate-500">
                            {vendedor.realized}/{vendedor.target}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}