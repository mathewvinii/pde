import React, { useState, useEffect, useCallback } from 'react';
import { Revenda } from '@/entities/Revenda';
import { User } from '@/entities/User';
import { Button } from "@/components/ui/button";
import { AlertTriangle, DollarSign, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";

import FinancialFilters from '../components/financeiro/FinancialFilters';
import ResellerFinancialCard from '../components/financeiro/ResellerFinancialCard';
import ResellerFinancialDetailsModal from '../components/financeiro/ResellerFinancialDetailsModal';

export default function GestaoFinanceiraPage() {
  const [allRevendas, setAllRevendas] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [filteredRevendas, setFilteredRevendas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    month: '',
    year: '',
    state: '',
    status: '',
    revendaId: '',
  });
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedRevenda, setSelectedRevenda] = useState(null);
  const { toast } = useToast();

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [revendasData, usersData] = await Promise.all([
        Revenda.list(),
        User.list(), // Lista todos os usuários para contagem
      ]);

      const sortedRevendas = revendasData.sort((a, b) => a.name.localeCompare(b.name));
      setAllRevendas(sortedRevendas);
      setFilteredRevendas(sortedRevendas);
      setAllUsers(usersData);

    } catch (err) {
      console.error("Erro ao carregar dados financeiros:", err);
      setError("Falha ao carregar os dados. Tente novamente.");
      toast({ title: "Erro de Carregamento", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Contagem de usuários ativos por revenda
  

  useEffect(() => {
    let tempRevendas = [...allRevendas];
    
    if (filters.state) tempRevendas = tempRevendas.filter(r => r.state === filters.state);
    if (filters.status) tempRevendas = tempRevendas.filter(r => r.financialStatus === filters.status);
    if (filters.revendaId) tempRevendas = tempRevendas.filter(r => r.id === filters.revendaId);

    if (filters.month && filters.year) {
      const targetMonthRef = `${filters.year}-${filters.month}`;
      tempRevendas = tempRevendas.filter(r => {
        if (r.financialStatus === 'Em dia' && r.lastPaymentMonthReference) {
          // Se está em dia, o "mês de referência" é o próximo ao último pago
          const [lastYear, lastMonth] = r.lastPaymentMonthReference.split('-').map(Number);
          const nextPaymentDate = new Date(lastYear, lastMonth); // Mês é 0-indexed, mas `lastMonth` é 1-indexed
          const nextPaymentMonthRef = `${nextPaymentDate.getFullYear()}-${String(nextPaymentDate.getMonth() + 1).padStart(2, '0')}`;
          return nextPaymentMonthRef === targetMonthRef;
        } else if (r.financialStatus === 'Pendente' || r.financialStatus === 'Bloqueado') {
          // Se pendente/bloqueado, o "mês de referência" é o último pago + 1, ou o mês atual se nunca pagou
          if(r.lastPaymentMonthReference) {
            const [lastYear, lastMonth] = r.lastPaymentMonthReference.split('-').map(Number);
            const pendingPaymentDate = new Date(lastYear, lastMonth);
            const pendingPaymentMonthRef = `${pendingPaymentDate.getFullYear()}-${String(pendingPaymentDate.getMonth() + 1).padStart(2, '0')}`;
            return pendingPaymentMonthRef === targetMonthRef;
          } else {
            // Se nunca pagou, considera o mês atual como referência para pendência
            const currentRef = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
            return currentRef === targetMonthRef;
          }
        }
        return false; // Default case if status logic doesn't match
      });
    } else if (filters.month || filters.year) {
        // Se apenas mês ou ano está selecionado, pode ser complexo filtrar de forma precisa
        // Por ora, vamos manter simples: ou ambos são usados, ou nenhum para filtro de período.
        // Poderia alertar o usuário ou filtrar de forma mais abrangente.
        // Para esta versão, não aplicaremos filtro de período parcial.
    }


    setFilteredRevendas(tempRevendas);
  }, [filters, allRevendas]);


  

  

  

  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center">
            <DollarSign className="w-8 h-8 mr-3" style={{ color: '#2563EB' }} /> Gestão Financeira
          </h1>
          <p className="text-slate-600 mt-1">Controle mensalidades, status de pagamento e licenças.</p>
        </div>
      </header>

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-6 bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-md"
        >
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2" />
            <span className="font-semibold">Erro:</span>
            <span className="ml-1">{error}</span>
          </div>
        </motion.div>
      )}

      <FinancialFilters
        filters={filters}
        onFilterChange={(name, value) => setFilters(prev => ({ ...prev, [name]: value }))}
        onResetFilters={() => setFilters({
          month: '',
          year: '',
          state: '',
          status: '',
          revendaId: '',
        })}
        revendaList={allRevendas}
      />

      <AnimatePresence>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        ) : filteredRevendas.length > 0 ? (
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {filteredRevendas.map((revenda) => (
              <ResellerFinancialCard
                key={revenda.id}
                revenda={revenda}
                activeUsersCount={allUsers.filter(u => u.revendaId === revenda.id).length}
                onDetailsClick={() => {
                  setSelectedRevenda(revenda);
                  setIsDetailsModalOpen(true);
                }}
              />
            ))}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center py-12 bg-white rounded-xl shadow-lg"
          >
            <DollarSign className="mx-auto h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">Nenhuma Revenda Encontrada</h3>
            <p className="text-slate-500">
              Tente ajustar os filtros ou verifique se há revendas cadastradas.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {isDetailsModalOpen && selectedRevenda && (
        <ResellerFinancialDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            setIsDetailsModalOpen(false);
            setSelectedRevenda(null);
          }}
          revenda={selectedRevenda}
          activeUsersCount={allUsers.filter(u => u.revendaId === selectedRevenda.id).length}
          onUpdate={loadInitialData}
        />
      )}
    </div>
  );
}