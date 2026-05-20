import React, { useState, useEffect, useMemo } from 'react';
import { Tarefa } from '@/entities/Tarefa';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  ListTodo,
  Calendar,
  TrendingUp,
  Play,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format, isPast, isToday, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import TarefaCard from '@/components/tarefas/TarefaCard';
import TarefaFormModal from '@/components/tarefas/TarefaFormModal';
import AITaskSuggester from '@/components/ai/AITaskSuggester';
import { Evaluation } from '@/entities/Evaluation';
import { ContratoConcorrente } from '@/entities/ContratoConcorrente';

export default function MinhasTarefas() {
  const [tarefas, setTarefas] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPrioridade, setFilterPrioridade] = useState('all');
  const [filterTipo, setFilterTipo] = useState('all');
  
  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingTarefa, setEditingTarefa] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deletingTarefa, setDeletingTarefa] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [evaluationsForAI, setEvaluationsForAI] = useState([]);
  const [contratosForAI, setContratosForAI] = useState([]);

  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [user, allTarefas, evalData, contratosData] = await Promise.all([
        User.me(),
        Tarefa.list('-created_date'),
        Evaluation.list('-evaluationDate', 100),
        ContratoConcorrente.list('-created_date', 50)
      ]);
      setCurrentUser(user);
      setEvaluationsForAI(evalData);
      setContratosForAI(contratosData);
      
      // Filtrar tarefas do usuário atual (ou todas se for admin)
      const isAdmin = user.role === 'admin' || user.tipo_usuario === 'Administrador';
      const userTarefas = isAdmin 
        ? allTarefas 
        : allTarefas.filter(t => t.responsavelId === user.id || t.criadorId === user.id);
      
      setTarefas(userTarefas);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({ title: 'Erro', description: 'Erro ao carregar tarefas.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Estatísticas
  const stats = useMemo(() => {
    const minhasTarefas = tarefas.filter(t => t.responsavelId === currentUser?.id);
    const pendentes = minhasTarefas.filter(t => t.status === 'pendente').length;
    const emAndamento = minhasTarefas.filter(t => t.status === 'em_andamento').length;
    const concluidas = minhasTarefas.filter(t => t.status === 'concluida').length;
    const atrasadas = minhasTarefas.filter(t => 
      t.dataVencimento && 
      isPast(new Date(t.dataVencimento)) && 
      t.status !== 'concluida' && 
      t.status !== 'cancelada'
    ).length;
    const vencemHoje = minhasTarefas.filter(t => 
      t.dataVencimento && 
      isToday(new Date(t.dataVencimento)) &&
      t.status !== 'concluida' && 
      t.status !== 'cancelada'
    ).length;

    return { pendentes, emAndamento, concluidas, atrasadas, vencemHoje, total: minhasTarefas.length };
  }, [tarefas, currentUser]);

  // Filtrar tarefas
  const filteredTarefas = useMemo(() => {
    let filtered = tarefas;

    // Filtro por tab
    if (activeTab === 'minhas') {
      filtered = filtered.filter(t => t.responsavelId === currentUser?.id);
    } else if (activeTab === 'criadas') {
      filtered = filtered.filter(t => t.criadorId === currentUser?.id && t.responsavelId !== currentUser?.id);
    } else if (activeTab === 'atrasadas') {
      filtered = filtered.filter(t => 
        t.dataVencimento && 
        isPast(new Date(t.dataVencimento)) && 
        t.status !== 'concluida' && 
        t.status !== 'cancelada'
      );
    } else if (activeTab === 'semana') {
      const weekStart = startOfWeek(new Date(), { locale: ptBR });
      const weekEnd = endOfWeek(new Date(), { locale: ptBR });
      filtered = filtered.filter(t => 
        t.dataVencimento && 
        isWithinInterval(new Date(t.dataVencimento), { start: weekStart, end: weekEnd })
      );
    }

    // Filtro por busca
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(t =>
        t.titulo?.toLowerCase().includes(lower) ||
        t.descricao?.toLowerCase().includes(lower) ||
        t.responsavelNome?.toLowerCase().includes(lower) ||
        t.clienteNome?.toLowerCase().includes(lower)
      );
    }

    // Filtro por prioridade
    if (filterPrioridade !== 'all') {
      filtered = filtered.filter(t => t.prioridade === filterPrioridade);
    }

    // Filtro por tipo
    if (filterTipo !== 'all') {
      filtered = filtered.filter(t => t.tipo === filterTipo);
    }

    // Ordenar: atrasadas primeiro, depois por data de vencimento
    return filtered.sort((a, b) => {
      const aOverdue = a.dataVencimento && isPast(new Date(a.dataVencimento)) && a.status !== 'concluida';
      const bOverdue = b.dataVencimento && isPast(new Date(b.dataVencimento)) && b.status !== 'concluida';
      
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      
      if (a.dataVencimento && b.dataVencimento) {
        return new Date(a.dataVencimento) - new Date(b.dataVencimento);
      }
      return 0;
    });
  }, [tarefas, activeTab, searchTerm, filterPrioridade, filterTipo, currentUser]);

  const handleStatusChange = async (tarefa, newStatus) => {
    try {
      const updateData = { status: newStatus };
      if (newStatus === 'concluida') {
        updateData.dataConclusao = new Date().toISOString();
      }
      await Tarefa.update(tarefa.id, updateData);
      toast({ title: 'Sucesso', description: `Tarefa ${newStatus === 'concluida' ? 'concluída' : 'atualizada'}!` });
      loadData();
    } catch (error) {
      toast({ title: 'Erro', description: 'Erro ao atualizar tarefa.', variant: 'destructive' });
    }
  };

  const handleEdit = (tarefa) => {
    setEditingTarefa(tarefa);
    setIsFormModalOpen(true);
  };

  const handleDelete = (tarefa) => {
    setDeletingTarefa(tarefa);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingTarefa) return;
    setIsDeleting(true);
    try {
      await Tarefa.delete(deletingTarefa.id);
      toast({ title: 'Sucesso', description: 'Tarefa excluída!' });
      setIsDeleteDialogOpen(false);
      setDeletingTarefa(null);
      loadData();
    } catch (error) {
      toast({ title: 'Erro', description: 'Erro ao excluir tarefa.', variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#2563EB' }} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <ListTodo className="w-8 h-8" style={{ color: '#2563EB' }} />
            Minhas Tarefas
          </h1>
          <p className="text-slate-600 mt-1">Gerencie suas tarefas e acompanhe o progresso</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadData}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
          <Button onClick={() => { setEditingTarefa(null); setIsFormModalOpen(true); }} style={{ background: '#2563EB' }} className="hover:opacity-90">
            <Plus className="w-4 h-4 mr-2" />
            Nova Tarefa
          </Button>
        </div>
      </div>

      {/* Sugestões de IA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          {/* Cards de Estatísticas */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-700">{stats.pendentes}</p>
                <p className="text-sm text-yellow-600">Pendentes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Play className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-700">{stats.emAndamento}</p>
                <p className="text-sm text-blue-600">Em Andamento</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-700">{stats.concluidas}</p>
                <p className="text-sm text-green-600">Concluídas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-red-700">{stats.atrasadas}</p>
                <p className="text-sm text-red-600">Atrasadas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Calendar className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-700">{stats.vencemHoje}</p>
                <p className="text-sm text-amber-600">Vencem Hoje</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
        </div>

        {/* Widget de Sugestões IA */}
        <AITaskSuggester
          evaluations={evaluationsForAI}
          currentUser={currentUser}
          contratos={contratosForAI}
          onTaskCreated={loadData}
        />
      </div>

      {/* Filtros e Tabs */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Buscar tarefas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterPrioridade} onValueChange={setFilterPrioridade}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Prioridade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas Prioridades</SelectItem>
                <SelectItem value="urgente">Urgente</SelectItem>
                <SelectItem value="alta">Alta</SelectItem>
                <SelectItem value="media">Média</SelectItem>
                <SelectItem value="baixa">Baixa</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterTipo} onValueChange={setFilterTipo}>
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Tipos</SelectItem>
                <SelectItem value="follow_up">Follow-up</SelectItem>
                <SelectItem value="correcao">Correção</SelectItem>
                <SelectItem value="oportunidade">Oportunidade</SelectItem>
                <SelectItem value="geral">Geral</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabs e Lista */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border">
          <TabsTrigger value="todas">Todas</TabsTrigger>
          <TabsTrigger value="minhas">
            Minhas
            {stats.pendentes + stats.emAndamento > 0 && (
              <Badge className="ml-2" style={{ background: '#EFF6FF', color: '#2563EB' }}>{stats.pendentes + stats.emAndamento}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="criadas">Criadas por Mim</TabsTrigger>
          <TabsTrigger value="atrasadas">
            Atrasadas
            {stats.atrasadas > 0 && (
              <Badge className="ml-2 bg-red-100 text-red-700">{stats.atrasadas}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="semana">Esta Semana</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {filteredTarefas.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <ListTodo className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Nenhuma tarefa encontrada</p>
                <Button 
                  onClick={() => { setEditingTarefa(null); setIsFormModalOpen(true); }}
                  className="mt-4"
                  variant="outline"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Nova Tarefa
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredTarefas.map(tarefa => (
                <TarefaCard
                  key={tarefa.id}
                  tarefa={tarefa}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                  showResponsavel={activeTab !== 'minhas'}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal de Formulário */}
      <TarefaFormModal
        isOpen={isFormModalOpen}
        onClose={() => { setIsFormModalOpen(false); setEditingTarefa(null); }}
        tarefa={editingTarefa}
        currentUser={currentUser}
        onSuccess={loadData}
      />

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Excluir Tarefa
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir a tarefa "{deletingTarefa?.titulo}"?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isDeleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}