import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Store, ChevronRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RecentClientsWidget({ onClientSelect, selectedClientId }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecentClients();
  }, []);

  const loadRecentClients = async () => {
    try {
      setLoading(true);
      const evaluations = await base44.entities.Evaluation.filter({}, '-evaluationDate', 20);
      
      if (!evaluations || evaluations.length === 0) {
        setClients([]);
        return;
      }

      const uniqueClients = new Map();
      for (const evaluation of evaluations) {
        if (!uniqueClients.has(evaluation.clientId)) {
          uniqueClients.set(evaluation.clientId, {
            id: evaluation.clientId,
            name: evaluation.clientName,
            score: evaluation.score || 0,
            evaluationDate: evaluation.evaluationDate,
            latestScore: evaluation.score,
          });
        }
      }

      setClients(Array.from(uniqueClients.values()).slice(0, 5));
    } catch (err) {
      console.error('Erro ao carregar PDVs recentes:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="px-3 py-2 flex items-center justify-center">
        <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
      </div>
    );
  }

  if (clients.length === 0) {
    return null;
  }

  return (
    <div className="px-3 py-2 border-t border-slate-100 bg-white shrink-0 space-y-1.5">
      <p className="text-[9px] text-slate-400 font-semibold uppercase tracking-widest">PDVs Recentes</p>
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {clients.map((client) => (
          <motion.button
            key={client.id}
            onClick={() => onClientSelect(client)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex-shrink-0 px-3 py-2 rounded-xl border transition-all flex items-center gap-2 whitespace-nowrap text-xs ${
              selectedClientId === client.id
                ? 'bg-violet-100 border-violet-300 text-violet-700 font-semibold'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-violet-50 hover:border-violet-200'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span className="truncate max-w-[100px]">{client.name}</span>
            {client.latestScore !== undefined && (
              <span className="text-[10px] font-bold text-slate-500">
                {Math.round(client.latestScore)}%
              </span>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}