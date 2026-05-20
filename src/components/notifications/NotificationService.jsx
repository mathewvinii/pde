import { Notificacao } from '@/entities/Notificacao';
import { User } from '@/entities/User';
import { createPageUrl } from '@/utils';

/**
 * Serviço de notificações para criar notificações em diferentes contextos
 */
class NotificationService {
  
  /**
   * Criar notificação de nova tarefa atribuída
   */
  async notifyTarefaAtribuida(tarefa, criadorNome) {
    if (!tarefa.responsavelId) return;

    const userPrefs = await this.getUserPreferences(tarefa.responsavelId);
    if (!userPrefs.tarefa_atribuida) return;

    await Notificacao.create({
      usuarioId: tarefa.responsavelId,
      usuarioEmail: tarefa.responsavelEmail,
      tipo: 'tarefa_atribuida',
      titulo: 'Nova tarefa atribuída',
      mensagem: `${criadorNome} atribuiu a tarefa "${tarefa.titulo}" para você.`,
      prioridade: tarefa.prioridade === 'urgente' ? 'alta' : 'media',
      link: createPageUrl('MinhasTarefas'),
      entidadeId: tarefa.id,
      entidadeTipo: 'Tarefa',
      metadados: {
        tarefaTitulo: tarefa.titulo,
        criadorNome,
        prioridade: tarefa.prioridade,
        dataVencimento: tarefa.dataVencimento
      }
    });
  }

  /**
   * Criar notificação de tarefa próxima do vencimento
   */
  async notifyTarefaVencimento(tarefa, diasRestantes) {
    if (!tarefa.responsavelId) return;

    const userPrefs = await this.getUserPreferences(tarefa.responsavelId);
    if (!userPrefs.tarefa_vencimento) return;

    const mensagem = diasRestantes === 0 
      ? `A tarefa "${tarefa.titulo}" vence hoje!`
      : `A tarefa "${tarefa.titulo}" vence em ${diasRestantes} dia(s).`;

    await Notificacao.create({
      usuarioId: tarefa.responsavelId,
      usuarioEmail: tarefa.responsavelEmail,
      tipo: 'tarefa_vencimento',
      titulo: diasRestantes === 0 ? 'Tarefa vence hoje!' : 'Tarefa próxima do vencimento',
      mensagem,
      prioridade: diasRestantes === 0 ? 'alta' : 'media',
      link: createPageUrl('MinhasTarefas'),
      entidadeId: tarefa.id,
      entidadeTipo: 'Tarefa',
      metadados: {
        tarefaTitulo: tarefa.titulo,
        diasRestantes,
        dataVencimento: tarefa.dataVencimento
      }
    });
  }

  /**
   * Criar notificação de atualização de status de avaliação
   */
  async notifyAvaliacaoStatus(avaliacao, novoStatus, usuarioIds = []) {
    const statusLabels = {
      'Aprovada': 'aprovada',
      'Reprovada': 'reprovada',
      'Pendente': 'pendente',
      'Enviada': 'enviada'
    };

    for (const usuarioId of usuarioIds) {
      const userPrefs = await this.getUserPreferences(usuarioId);
      if (!userPrefs.avaliacao_status) continue;

      await Notificacao.create({
        usuarioId,
        tipo: 'avaliacao_status',
        titulo: `Avaliação ${statusLabels[novoStatus] || novoStatus}`,
        mensagem: `A avaliação de "${avaliacao.clientName}" foi ${statusLabels[novoStatus] || novoStatus}.`,
        prioridade: novoStatus === 'Reprovada' ? 'alta' : 'media',
        link: createPageUrl('Dashboard') + '?tab=history',
        entidadeId: avaliacao.id,
        entidadeTipo: 'Evaluation',
        metadados: {
          clienteNome: avaliacao.clientName,
          novoStatus,
          score: avaliacao.score
        }
      });
    }
  }

  /**
   * Criar notificação de novo material disponível
   */
  async notifyMaterialNovo(material, usuarioIds = []) {
    for (const usuarioId of usuarioIds) {
      const userPrefs = await this.getUserPreferences(usuarioId);
      if (!userPrefs.material_novo) continue;

      await Notificacao.create({
        usuarioId,
        tipo: 'material_novo',
        titulo: 'Novo material disponível',
        mensagem: `O material "${material.descricao_material}" está disponível no sistema.`,
        prioridade: 'baixa',
        link: createPageUrl('Materiais'),
        entidadeId: material.id,
        entidadeTipo: 'MaterialMerch',
        metadados: {
          materialCodigo: material.codigo_material,
          materialDescricao: material.descricao_material,
          tipoMaterial: material.tipo_material
        }
      });
    }
  }

  /**
   * Criar notificação do sistema
   */
  async notifySistema(usuarioId, titulo, mensagem, link = null) {
    await Notificacao.create({
      usuarioId,
      tipo: 'sistema',
      titulo,
      mensagem,
      prioridade: 'media',
      link
    });
  }

  /**
   * Criar notificação de insight de IA
   */
  async notifyAIInsight(usuarioId, titulo, mensagem, link = null) {
    await Notificacao.create({
      usuarioId,
      tipo: 'ai_insight',
      titulo,
      mensagem,
      prioridade: 'media',
      link,
      metadados: {
        source: 'ai_analysis'
      }
    });
  }

  /**
   * Criar notificação de alerta importante
   */
  async notifyAlerta(usuarioId, titulo, mensagem, prioridade = 'alta', link = null) {
    await Notificacao.create({
      usuarioId,
      tipo: 'lembrete',
      titulo,
      mensagem,
      prioridade,
      link
    });
  }

  /**
   * Obter preferências de notificação do usuário
   */
  async getUserPreferences(usuarioId) {
    try {
      const users = await User.filter({ id: usuarioId });
      const user = users[0];
      
      // Preferências padrão (todas ativadas)
      const defaultPrefs = {
        tarefa_atribuida: true,
        tarefa_vencimento: true,
        avaliacao_status: true,
        material_novo: true,
        email_enabled: false
      };

      return user?.notificationPreferences || defaultPrefs;
    } catch (error) {
      console.error('Erro ao obter preferências:', error);
      return {
        tarefa_atribuida: true,
        tarefa_vencimento: true,
        avaliacao_status: true,
        material_novo: true,
        email_enabled: false
      };
    }
  }

  /**
   * Verificar tarefas com vencimento próximo e enviar notificações
   * (para ser chamado por um job/cron)
   */
  async checkTarefasVencimento(tarefas) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    for (const tarefa of tarefas) {
      if (!tarefa.dataVencimento || tarefa.status === 'concluida' || tarefa.status === 'cancelada') {
        continue;
      }

      const vencimento = new Date(tarefa.dataVencimento);
      vencimento.setHours(0, 0, 0, 0);
      
      const diffTime = vencimento.getTime() - hoje.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      // Notificar se vence hoje ou em 1-3 dias
      if (diffDays >= 0 && diffDays <= 3 && !tarefa.lembreteEnviado) {
        await this.notifyTarefaVencimento(tarefa, diffDays);
      }
    }
  }
}

export const notificationService = new NotificationService();
export default notificationService;