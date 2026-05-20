import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tarefa } from '@/entities/Tarefa';
import { User } from '@/entities/User';
import { useToast } from '@/components/ui/use-toast';
import { notificationService } from '@/components/notifications/NotificationService';
import { Loader2, ClipboardList, Calendar, User as UserIcon, Flag, AlertCircle, Sparkles } from 'lucide-react';
import { format } from 'date-fns';
import AIContentAssistant from '@/components/ai/AIContentAssistant';

const TIPO_OPTIONS = [
  { value: 'follow_up', label: 'Follow-up', color: 'bg-blue-100 text-blue-700' },
  { value: 'correcao', label: 'Correção', color: 'bg-red-100 text-red-700' },
  { value: 'oportunidade', label: 'Oportunidade', color: 'bg-green-100 text-green-700' },
  { value: 'geral', label: 'Geral', color: 'bg-slate-100 text-slate-700' }
];

const PRIORIDADE_OPTIONS = [
  { value: 'baixa', label: 'Baixa', color: 'bg-slate-100 text-slate-600' },
  { value: 'media', label: 'Média', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'alta', label: 'Alta', color: 'bg-orange-100 text-orange-700' },
  { value: 'urgente', label: 'Urgente', color: 'bg-red-100 text-red-700' }
];

export default function TarefaFormModal({ 
  isOpen, 
  onClose, 
  tarefa = null, 
  evaluation = null,
  currentUser = null,
  onSuccess 
}) {
  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    tipo: 'geral',
    prioridade: 'media',
    dataVencimento: '',
    responsavelId: '',
    observacoes: ''
  });
  const [usuarios, setUsuarios] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      loadUsuarios();
      
      if (tarefa) {
        setFormData({
          titulo: tarefa.titulo || '',
          descricao: tarefa.descricao || '',
          tipo: tarefa.tipo || 'geral',
          prioridade: tarefa.prioridade || 'media',
          dataVencimento: tarefa.dataVencimento || '',
          responsavelId: tarefa.responsavelId || '',
          observacoes: tarefa.observacoes || ''
        });
      } else if (evaluation) {
        // Pré-preencher com dados da avaliação
        const defaultTitle = evaluation.score < 70 
          ? `Follow-up: ${evaluation.clientName} - Pontuação ${evaluation.score}%`
          : `Oportunidade: ${evaluation.clientName}`;
        
        setFormData({
          titulo: defaultTitle,
          descricao: `Tarefa criada a partir da avaliação de ${evaluation.clientName} realizada em ${format(new Date(evaluation.evaluationDate), 'dd/MM/yyyy')}.`,
          tipo: evaluation.score < 70 ? 'correcao' : 'oportunidade',
          prioridade: evaluation.score < 50 ? 'alta' : 'media',
          dataVencimento: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
          responsavelId: '',
          observacoes: ''
        });
      } else {
        setFormData({
          titulo: '',
          descricao: '',
          tipo: 'geral',
          prioridade: 'media',
          dataVencimento: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
          responsavelId: '',
          observacoes: ''
        });
      }
    }
  }, [isOpen, tarefa, evaluation]);

  const loadUsuarios = async () => {
    setIsLoading(true);
    try {
      const data = await User.list();
      setUsuarios(data.filter(u => u.status !== 'inativo'));
    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.titulo.trim()) {
      toast({ title: 'Erro', description: 'O título é obrigatório.', variant: 'destructive' });
      return;
    }
    if (!formData.responsavelId) {
      toast({ title: 'Erro', description: 'Selecione um responsável.', variant: 'destructive' });
      return;
    }

    setIsSaving(true);
    try {
      const responsavel = usuarios.find(u => u.id === formData.responsavelId);
      
      const tarefaData = {
        ...formData,
        responsavelNome: responsavel?.full_name || '',
        responsavelEmail: responsavel?.email || '',
        criadorId: currentUser?.id,
        criadorNome: currentUser?.full_name,
        status: tarefa?.status || 'pendente'
      };

      // Adicionar dados da avaliação se existir
      if (evaluation && !tarefa) {
        tarefaData.avaliacaoId = evaluation.id;
        tarefaData.avaliacaoClienteNome = evaluation.clientName;
        tarefaData.avaliacaoScore = evaluation.score;
        tarefaData.revendaId = evaluation.revendaId;
        tarefaData.revendaNome = evaluation.resaleName;
        tarefaData.clienteId = evaluation.clientId;
        tarefaData.clienteNome = evaluation.clientName;
      }

      if (tarefa) {
        await Tarefa.update(tarefa.id, tarefaData);
        toast({ title: 'Sucesso', description: 'Tarefa atualizada!' });
      } else {
        const novaTarefa = await Tarefa.create(tarefaData);
        // Enviar notificação ao responsável
        if (tarefaData.responsavelId !== currentUser?.id) {
          await notificationService.notifyTarefaAtribuida(
            { ...novaTarefa, ...tarefaData },
            currentUser?.full_name || 'Sistema'
          );
        }
        toast({ title: 'Sucesso', description: 'Tarefa criada!' });
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Erro ao salvar tarefa:', error);
      toast({ title: 'Erro', description: 'Erro ao salvar tarefa.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-purple-600" />
            {tarefa ? 'Editar Tarefa' : 'Nova Tarefa'}
          </DialogTitle>
          {evaluation && (
            <DialogDescription>
              Criando tarefa a partir da avaliação de <strong>{evaluation.clientName}</strong>
              {evaluation.score !== undefined && (
                <Badge className={`ml-2 ${evaluation.score < 70 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                  {evaluation.score}%
                </Badge>
              )}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="titulo">Título *</Label>
            <Input
              id="titulo"
              value={formData.titulo}
              onChange={(e) => setFormData(p => ({ ...p, titulo: e.target.value }))}
              placeholder="Título da tarefa"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="descricao">Descrição</Label>
              <AIContentAssistant
                context={formData.titulo}
                contextType="evaluation"
                onApplyContent={(content) => setFormData(p => ({ ...p, descricao: content }))}
                triggerVariant="icon"
              />
            </div>
            <Textarea
              id="descricao"
              value={formData.descricao}
              onChange={(e) => setFormData(p => ({ ...p, descricao: e.target.value }))}
              placeholder="Descreva a tarefa..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={formData.tipo} onValueChange={(v) => setFormData(p => ({ ...p, tipo: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPO_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        <Badge className={opt.color}>{opt.label}</Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Prioridade</Label>
              <Select value={formData.prioridade} onValueChange={(v) => setFormData(p => ({ ...p, prioridade: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORIDADE_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        <Flag className={`w-3 h-3 ${opt.value === 'urgente' ? 'text-red-600' : opt.value === 'alta' ? 'text-orange-600' : opt.value === 'media' ? 'text-yellow-600' : 'text-slate-400'}`} />
                        {opt.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dataVencimento">Data de Vencimento</Label>
              <Input
                id="dataVencimento"
                type="date"
                value={formData.dataVencimento}
                onChange={(e) => setFormData(p => ({ ...p, dataVencimento: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Responsável *</Label>
              <Select value={formData.responsavelId} onValueChange={(v) => setFormData(p => ({ ...p, responsavelId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {usuarios.map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      <div className="flex items-center gap-2">
                        <UserIcon className="w-3 h-3" />
                        {user.full_name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => setFormData(p => ({ ...p, observacoes: e.target.value }))}
              placeholder="Observações adicionais..."
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving} className="bg-purple-600 hover:bg-purple-700">
            {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {tarefa ? 'Salvar' : 'Criar Tarefa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}