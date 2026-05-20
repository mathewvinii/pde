import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Calendar, 
  User, 
  Flag, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  MoreVertical,
  Edit,
  Trash2,
  Play,
  XCircle,
  ExternalLink
} from 'lucide-react';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { format, isPast, isToday, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const STATUS_CONFIG = {
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: Clock },
  em_andamento: { label: 'Em Andamento', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Play },
  concluida: { label: 'Concluída', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle },
  cancelada: { label: 'Cancelada', color: 'bg-slate-100 text-slate-500 border-slate-200', icon: XCircle }
};

const PRIORIDADE_CONFIG = {
  baixa: { label: 'Baixa', color: 'text-slate-400' },
  media: { label: 'Média', color: 'text-yellow-500' },
  alta: { label: 'Alta', color: 'text-orange-500' },
  urgente: { label: 'Urgente', color: 'text-red-500' }
};

const TIPO_CONFIG = {
  follow_up: { label: 'Follow-up', color: 'bg-blue-50 text-blue-600' },
  correcao: { label: 'Correção', color: 'bg-red-50 text-red-600' },
  oportunidade: { label: 'Oportunidade', color: 'bg-green-50 text-green-600' },
  geral: { label: 'Geral', color: 'bg-slate-50 text-slate-600' }
};

export default function TarefaCard({ 
  tarefa, 
  onEdit, 
  onDelete, 
  onStatusChange,
  showResponsavel = true,
  compact = false 
}) {
  const statusConfig = STATUS_CONFIG[tarefa.status] || STATUS_CONFIG.pendente;
  const prioridadeConfig = PRIORIDADE_CONFIG[tarefa.prioridade] || PRIORIDADE_CONFIG.media;
  const tipoConfig = TIPO_CONFIG[tarefa.tipo] || TIPO_CONFIG.geral;
  const StatusIcon = statusConfig.icon;

  const isOverdue = tarefa.dataVencimento && isPast(new Date(tarefa.dataVencimento)) && tarefa.status !== 'concluida' && tarefa.status !== 'cancelada';
  const isDueToday = tarefa.dataVencimento && isToday(new Date(tarefa.dataVencimento));
  const daysUntilDue = tarefa.dataVencimento ? differenceInDays(new Date(tarefa.dataVencimento), new Date()) : null;

  if (compact) {
    return (
      <div className={`flex items-center gap-3 p-3 rounded-lg border ${isOverdue ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'} hover:shadow-sm transition-shadow`}>
        <Flag className={`w-4 h-4 flex-shrink-0 ${prioridadeConfig.color}`} />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-800 truncate text-sm">{tarefa.titulo}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <Badge className={`${statusConfig.color} text-xs`}>{statusConfig.label}</Badge>
            {tarefa.dataVencimento && (
              <span className={`text-xs ${isOverdue ? 'text-red-600' : 'text-slate-500'}`}>
                {format(new Date(tarefa.dataVencimento), 'dd/MM')}
              </span>
            )}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {tarefa.status === 'pendente' && (
              <DropdownMenuItem onClick={() => onStatusChange(tarefa, 'em_andamento')}>
                <Play className="w-4 h-4 mr-2" /> Iniciar
              </DropdownMenuItem>
            )}
            {tarefa.status === 'em_andamento' && (
              <DropdownMenuItem onClick={() => onStatusChange(tarefa, 'concluida')}>
                <CheckCircle className="w-4 h-4 mr-2" /> Concluir
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onEdit(tarefa)}>
              <Edit className="w-4 h-4 mr-2" /> Editar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <Card className={`overflow-hidden transition-all hover:shadow-md ${isOverdue ? 'border-red-300 bg-red-50/30' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Badge className={tipoConfig.color}>{tipoConfig.label}</Badge>
              <Badge className={statusConfig.color}>
                <StatusIcon className="w-3 h-3 mr-1" />
                {statusConfig.label}
              </Badge>
              {isOverdue && (
                <Badge className="bg-red-100 text-red-700 border-red-200">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Atrasada
                </Badge>
              )}
              {isDueToday && !isOverdue && (
                <Badge className="bg-amber-100 text-amber-700">Vence Hoje</Badge>
              )}
            </div>

            <h3 className="font-semibold text-slate-800 mb-1">{tarefa.titulo}</h3>
            
            {tarefa.descricao && (
              <p className="text-sm text-slate-600 mb-3 line-clamp-2">{tarefa.descricao}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
              <div className="flex items-center gap-1">
                <Flag className={`w-4 h-4 ${prioridadeConfig.color}`} />
                <span>{prioridadeConfig.label}</span>
              </div>

              {tarefa.dataVencimento && (
                <div className={`flex items-center gap-1 ${isOverdue ? 'text-red-600' : ''}`}>
                  <Calendar className="w-4 h-4" />
                  <span>{format(new Date(tarefa.dataVencimento), "dd 'de' MMM", { locale: ptBR })}</span>
                  {daysUntilDue !== null && daysUntilDue > 0 && daysUntilDue <= 3 && (
                    <span className="text-amber-600">({daysUntilDue}d)</span>
                  )}
                </div>
              )}

              {showResponsavel && tarefa.responsavelNome && (
                <div className="flex items-center gap-1">
                  <User className="w-4 h-4" />
                  <span>{tarefa.responsavelNome}</span>
                </div>
              )}
            </div>

            {tarefa.avaliacaoClienteNome && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <Link 
                  to={createPageUrl('Dashboard') + '?tab=history'}
                  className="text-sm text-purple-600 hover:text-purple-700 flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  Avaliação: {tarefa.avaliacaoClienteNome}
                  {tarefa.avaliacaoScore !== undefined && (
                    <Badge className={`ml-1 ${tarefa.avaliacaoScore < 70 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                      {tarefa.avaliacaoScore}%
                    </Badge>
                  )}
                </Link>
              </div>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 flex-shrink-0">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {tarefa.status === 'pendente' && (
                <DropdownMenuItem onClick={() => onStatusChange(tarefa, 'em_andamento')}>
                  <Play className="w-4 h-4 mr-2 text-blue-600" /> Iniciar Tarefa
                </DropdownMenuItem>
              )}
              {tarefa.status === 'em_andamento' && (
                <DropdownMenuItem onClick={() => onStatusChange(tarefa, 'concluida')}>
                  <CheckCircle className="w-4 h-4 mr-2 text-green-600" /> Marcar como Concluída
                </DropdownMenuItem>
              )}
              {(tarefa.status === 'pendente' || tarefa.status === 'em_andamento') && (
                <DropdownMenuItem onClick={() => onStatusChange(tarefa, 'cancelada')}>
                  <XCircle className="w-4 h-4 mr-2 text-slate-500" /> Cancelar
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onEdit(tarefa)}>
                <Edit className="w-4 h-4 mr-2" /> Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDelete(tarefa)} className="text-red-600">
                <Trash2 className="w-4 h-4 mr-2" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}