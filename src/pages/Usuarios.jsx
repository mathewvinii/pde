import React, { useState, useEffect } from 'react';
import { User } from '@/entities/User';
import { Revenda } from '@/entities/Revenda';
import { TipoUsuario } from '@/entities/TipoUsuario';
import { Cargo } from '@/entities/Cargo';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Search, X, Loader2, Users, Filter, Grid3x3, List, UserCheck, UserX, Clock } from 'lucide-react';
import KpiCard from '../components/ui/KpiCard';
import { AnimatePresence, motion } from 'framer-motion';
import { Skeleton } from "@/components/ui/skeleton";
import VirtualizedListWrapper from '../components/ui/VirtualizedListWrapper';

import UserFormDialog from '../components/users/UserFormDialog';
import UserRow from '../components/users/UserRow';
import UserGroupByRevenda from '../components/users/UserGroupByRevenda';

export default function Usuarios() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [revendas, setRevendas] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [tiposUsuario, setTiposUsuario] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [groupByRevenda, setGroupByRevenda] = useState(false);
  const [filters, setFilters] = useState({
    name: '',
    tipoUsuario: '',
    cargo: '',
    revendaId: '',
    status: ''
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [usersData, revendasData, tiposUsuarioData, cargosData] = await Promise.all([
          User.list('-updated_date'),
          Revenda.list(),
          TipoUsuario.filter({ status: 'ativo' }),
          Cargo.filter({ status: 'ativo' })
        ]);
        setUsers(usersData || []);
        setFilteredUsers(usersData || []);
        setRevendas(revendasData || []);
        setTiposUsuario(tiposUsuarioData || []);
        setCargos(cargosData || []);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    let result = [...users];
    if (filters.name) {
      result = result.filter(u =>
        (u.full_name && u.full_name.toLowerCase().includes(filters.name.toLowerCase())) ||
        (u.email && u.email.toLowerCase().includes(filters.name.toLowerCase()))
      );
    }
    if (filters.tipoUsuario) result = result.filter(u => u.tipo_usuario === filters.tipoUsuario);
    if (filters.cargo) result = result.filter(u => u.cargo === filters.cargo);
    if (filters.revendaId) {
      result = result.filter(u =>
        (u.revendaIds && u.revendaIds.includes(filters.revendaId)) ||
        u.revendaId === filters.revendaId
      );
    }
    if (filters.status) result = result.filter(u => u.status === filters.status);
    setFilteredUsers(result);
  }, [filters, users]);

  const handleFilterChange = (name, value) => setFilters(prev => ({ ...prev, [name]: value }));
  const resetFilters = () => setFilters({ name: '', tipoUsuario: '', cargo: '', revendaId: '', status: '' });

  const handleEditUser = (user) => { setCurrentUser(user); setIsFormOpen(true); };
  const handleAddNewUser = () => { setCurrentUser(null); setIsFormOpen(true); };
  const handleFormClose = async (refreshData = false) => {
    setIsFormOpen(false);
    if (refreshData) {
      setLoading(true);
      try {
        const usersData = await User.list('-updated_date');
        setUsers(usersData);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    }
  };

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;

  const statusStats = {
    total: users.length,
    active: users.filter(u => u.status === 'active').length,
    pending: users.filter(u => u.status === 'pending_invitation').length,
    inactive: users.filter(u => u.status === 'inactive').length,
  };

  if (loading && users.length === 0) {
    return (
      <div className="min-h-screen" style={{ background: '#F5F7FA' }}>
        <div className="px-4 md:px-6 pt-5 pb-6" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
          <Skeleton className="h-7 w-48 bg-white/20 rounded-xl" />
        </div>
        <div className="p-4 md:p-6 space-y-4 max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
          <Skeleton className="h-12 w-full rounded-xl" />
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#F5F7FA' }}>
      {/* Header padronizado */}
      <div className="bg-gradient-to-br from-[#5B21B6] via-[#6D28D9] to-[#4338CA] px-4 md:px-6 pt-5 pb-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-2xl flex items-center justify-center border border-white/20">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-white leading-tight">Gestão de Usuários</h1>
              <p className="text-white/55 text-xs mt-0.5">Gerencie usuários, perfis e permissões</p>
            </div>
          </div>
          <Button
            onClick={handleAddNewUser}
            className="font-semibold rounded-xl gap-2 flex-shrink-0"
            style={{ background: '#2563EB', color: '#ffffff' }}
          >
            <UserPlus size={16} />
            <span className="hidden sm:inline">Novo Usuário</span>
            <span className="sm:hidden">Novo</span>
          </Button>
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-5 max-w-7xl mx-auto" style={{ background: '#F5F7FA' }}>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Total de Usuários" value={statusStats.total} icon={Users} variant="info" />
        <KpiCard label="Ativos" value={statusStats.active} icon={UserCheck} variant="success" />
        <KpiCard label="Pendentes" value={statusStats.pending} icon={Clock} variant="warning" />
        <KpiCard label="Inativos" value={statusStats.inactive} icon={UserX} variant="danger" />
      </div>

      {/* Search + Filter bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar por nome ou e-mail..."
            value={filters.name}
            onChange={e => handleFilterChange('name', e.target.value)}
            className="pl-9 bg-white border-slate-200 rounded-xl h-10"
          />
          {filters.name && (
            <button onClick={() => handleFilterChange('name', '')} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-4 h-4 text-slate-400 hover:text-slate-600" />
            </button>
          )}
        </div>
        <Button
          variant="outline"
          className={`rounded-xl h-10 gap-2 bg-white relative`}
          onClick={() => setShowFilters(!showFilters)}
          style={showFilters ? { borderColor: '#2563EB', color: '#2563EB' } : {}}
        >
          <Filter className="w-4 h-4" />
          <span className="hidden sm:inline">Filtros</span>
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 text-white text-[10px] font-bold rounded-full flex items-center justify-center" style={{ background: '#2563EB' }}>
              {activeFiltersCount}
            </span>
          )}
        </Button>
        {activeFiltersCount > 0 && (
          <Button variant="ghost" className="rounded-xl h-10 text-slate-500 hover:text-red-600 px-3" onClick={resetFilters}>
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <Select value={filters.tipoUsuario} onValueChange={v => handleFilterChange('tipoUsuario', v === '__all__' ? '' : v)}>
                <SelectTrigger className="rounded-xl border-slate-200 h-9 text-sm">
                  <SelectValue placeholder="Tipo de Usuário" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Todos os tipos</SelectItem>
                  {tiposUsuario.map(t => <SelectItem key={t.id} value={t.nome}>{t.nome}</SelectItem>)}
                </SelectContent>
              </Select>

              <Select value={filters.cargo} onValueChange={v => handleFilterChange('cargo', v === '__all__' ? '' : v)}>
                <SelectTrigger className="rounded-xl border-slate-200 h-9 text-sm">
                  <SelectValue placeholder="Cargo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Todos os cargos</SelectItem>
                  {cargos.map(c => <SelectItem key={c.id} value={c.nome}>{c.nome}</SelectItem>)}
                </SelectContent>
              </Select>

              <Select value={filters.revendaId} onValueChange={v => handleFilterChange('revendaId', v === '__all__' ? '' : v)}>
                <SelectTrigger className="rounded-xl border-slate-200 h-9 text-sm">
                  <SelectValue placeholder="Revenda" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Todas as revendas</SelectItem>
                  {revendas.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>

              <Select value={filters.status} onValueChange={v => handleFilterChange('status', v === '__all__' ? '' : v)}>
                <SelectTrigger className="rounded-xl border-slate-200 h-9 text-sm">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Todos os status</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="inactive">Inativo</SelectItem>
                  <SelectItem value="pending_invitation">Pendente</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results count + View toggle */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          <span className="font-semibold text-slate-700">{filteredUsers.length}</span> usuário{filteredUsers.length !== 1 ? 's' : ''} encontrado{filteredUsers.length !== 1 ? 's' : ''}
        </p>
        <div className="flex items-center gap-2">
          {loading && <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#2563EB' }} />}
          <div className="flex gap-1 bg-slate-200 rounded-lg p-1">
            <Button
              variant="ghost"
              size="sm"
              className={`h-7 px-3 rounded-md transition-all ${!groupByRevenda ? 'bg-white shadow-sm' : ''}`}
              onClick={() => setGroupByRevenda(false)}
              title="Visualização em lista"
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={`h-7 px-3 rounded-md transition-all ${groupByRevenda ? 'bg-white shadow-sm' : ''}`}
              onClick={() => setGroupByRevenda(true)}
              title="Agrupar por revenda"
            >
              <Grid3x3 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* List */}
      {loading && users.length === 0 ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 py-16 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="font-medium text-slate-600">Nenhum usuário encontrado</p>
          <p className="text-sm text-slate-400 mt-1">Tente ajustar os filtros ou adicione novos usuários.</p>
          {activeFiltersCount > 0 && (
            <Button variant="outline" size="sm" className="mt-4 rounded-xl" onClick={resetFilters}>
              Limpar filtros
            </Button>
          )}
        </div>
      ) : groupByRevenda ? (
        <>
          {/* Desktop Grouped View */}
          <div className="hidden md:block">
            <UserGroupByRevenda users={filteredUsers} revendas={revendas} onEdit={handleEditUser} isMobile={false} />
          </div>

          {/* Mobile Grouped View */}
          <div className="md:hidden">
            <UserGroupByRevenda users={filteredUsers} revendas={revendas} onEdit={handleEditUser} isMobile={true} />
          </div>
        </>
      ) : (
        <>
          {/* Desktop Table - Virtualized for performance */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <div className="w-full">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Usuário</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Tipo / Cargo</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Revendas</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Ações</th>
                    </tr>
                  </thead>
                </table>
                {loading ? (
                  <div className="py-10 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-purple-600 mx-auto" />
                  </div>
                ) : (
                  <VirtualizedListWrapper
                    items={filteredUsers}
                    itemHeight={65}
                    height={600}
                    noVirtualThreshold={40}
                    containerClassName="border-t border-slate-100"
                    renderItem={(user) => (
                      <table className="w-full" style={{ tableLayout: 'fixed' }}>
                        <tbody>
                          <tr className="border-b border-slate-100 hover:bg-slate-100/50">
                            <UserRow key={user.id} user={user} revendas={revendas} onEdit={handleEditUser} isMobile={false} />
                          </tr>
                        </tbody>
                      </table>
                    )}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredUsers.map(user => (
              <UserRow key={user.id} user={user} revendas={revendas} onEdit={handleEditUser} isMobile={true} />
            ))}
          </div>
        </>
      )}

      <AnimatePresence>
        {isFormOpen && (
          <UserFormDialog
            isOpen={isFormOpen}
            onClose={() => handleFormClose(false)}
            user={currentUser}
            revendas={revendas}
            tiposUsuario={tiposUsuario}
            cargos={cargos}
            onSave={() => handleFormClose(true)}
          />
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}