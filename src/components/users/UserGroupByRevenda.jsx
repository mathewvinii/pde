import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import UserRow from './UserRow';

export default function UserGroupByRevenda({ users, revendas, onEdit, isMobile = false }) {
  const [expandedGroups, setExpandedGroups] = useState({});

  const toggleGroup = (revendaId) => {
    setExpandedGroups(prev => ({
      ...prev,
      [revendaId]: !prev[revendaId]
    }));
  };

  // Agrupar usuários por revenda
  const groupedByRevenda = useMemo(() => {
    const groups = {};
    
    // Adicionar usuários com revendas
    users.forEach(user => {
      const revendaIds = user.revendaIds && Array.isArray(user.revendaIds) ? user.revendaIds : (user.revendaId ? [user.revendaId] : []);
      
      if (revendaIds.length > 0) {
        revendaIds.forEach(revendaId => {
          if (!groups[revendaId]) {
            groups[revendaId] = [];
          }
          groups[revendaId].push(user);
        });
      } else {
        // Usuários sem revenda
        if (!groups['__sem_revenda__']) {
          groups['__sem_revenda__'] = [];
        }
        groups['__sem_revenda__'].push(user);
      }
    });

    return groups;
  }, [users]);

  // Ordenar grupos por nome de revenda
  const sortedRevendaIds = useMemo(() => {
    return Object.keys(groupedByRevenda).sort((a, b) => {
      if (a === '__sem_revenda__') return 1;
      if (b === '__sem_revenda__') return -1;
      
      const revendaA = revendas.find(r => r.id === a);
      const revendaB = revendas.find(r => r.id === b);
      
      const nameA = revendaA?.name || '';
      const nameB = revendaB?.name || '';
      
      return nameA.localeCompare(nameB);
    });
  }, [groupedByRevenda, revendas]);

  if (isMobile) {
    return (
      <div className="space-y-3">
        {sortedRevendaIds.map(revendaId => {
          const revenda = revendaId === '__sem_revenda__' ? null : revendas.find(r => r.id === revendaId);
          const groupUsers = groupedByRevenda[revendaId];
          const isExpanded = expandedGroups[revendaId] !== false; // Expandir por padrão

          return (
            <div key={revendaId} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <button
                onClick={() => toggleGroup(revendaId)}
                className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex-1 text-left">
                  <h3 className="font-semibold text-slate-800 text-sm">
                    {revenda ? revenda.name : 'Sem Revenda'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {groupUsers.length} usuário{groupUsers.length !== 1 ? 's' : ''}
                  </p>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t border-slate-100 divide-y divide-slate-100"
                  >
                    {groupUsers.map(user => (
                      <div key={user.id} className="p-0">
                        <UserRow user={user} revendas={revendas} onEdit={onEdit} isMobile={true} />
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sortedRevendaIds.map(revendaId => {
        const revenda = revendaId === '__sem_revenda__' ? null : revendas.find(r => r.id === revendaId);
        const groupUsers = groupedByRevenda[revendaId];
        const isExpanded = expandedGroups[revendaId] !== false; // Expandir por padrão

        return (
          <div key={revendaId} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            {/* Group Header */}
            <button
              onClick={() => toggleGroup(revendaId)}
              className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition-colors border-b border-slate-100"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="w-3 h-3 rounded-full bg-purple-500" />
                <div className="text-left">
                  <h3 className="font-semibold text-slate-800">
                    {revenda ? revenda.name : 'Sem Revenda'}
                  </h3>
                  {revenda && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      Estado: {revenda.state} • Status: {revenda.status === 'ativa' ? '✓ Ativa' : '✗ Inativa'}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
                  {groupUsers.length}
                </span>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </button>

            {/* Group Content */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <table className="w-full">
                    <tbody className="divide-y divide-slate-100">
                      {groupUsers.map(user => (
                        <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                          <UserRow user={user} revendas={revendas} onEdit={onEdit} isMobile={false} isTableRow={true} />
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}