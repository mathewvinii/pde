import { AuditLog } from '@/entities/AuditLog';
import { User } from '@/entities/User';

/**
 * Serviço centralizado para registro de auditoria
 */
class AuditService {
  constructor() {
    this.currentUser = null;
  }

  async getCurrentUser() {
    if (!this.currentUser) {
      try {
        this.currentUser = await User.me();
      } catch (err) {
        console.error('Erro ao obter usuário para auditoria:', err);
      }
    }
    return this.currentUser;
  }

  clearCache() {
    this.currentUser = null;
  }

  /**
   * Registra uma ação no log de auditoria
   */
  async log({
    action,
    entityName,
    entityId = null,
    entityTitle = null,
    module = null,
    details = null,
    severity = 'info'
  }) {
    try {
      const user = await this.getCurrentUser();
      if (!user) {
        console.warn('Usuário não autenticado - auditoria não registrada');
        return null;
      }

      const logEntry = {
        userId: user.id,
        userName: user.full_name,
        userEmail: user.email,
        userRole: user.tipo_usuario || user.role,
        action,
        entityName,
        entityId,
        entityTitle,
        module,
        details,
        severity,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        timestamp: new Date().toISOString()
      };

      const result = await AuditLog.create(logEntry);
      return result;
    } catch (err) {
      console.error('Erro ao registrar auditoria:', err);
      return null;
    }
  }

  // Ações de Formulários
  async logFormCreate(form) {
    return this.log({
      action: 'CREATE',
      entityName: 'CustomForm',
      entityId: form.id,
      entityTitle: form.title,
      module: 'Formulários',
      details: { questionsCount: form.questions?.length || 0 },
      severity: 'info'
    });
  }

  async logFormUpdate(form, changedFields = []) {
    return this.log({
      action: 'UPDATE',
      entityName: 'CustomForm',
      entityId: form.id,
      entityTitle: form.title,
      module: 'Formulários',
      details: { changedFields },
      severity: 'info'
    });
  }

  async logFormDelete(form) {
    return this.log({
      action: 'DELETE',
      entityName: 'CustomForm',
      entityId: form.id,
      entityTitle: form.title,
      module: 'Formulários',
      details: { formData: form },
      severity: 'warning'
    });
  }

  // Ações de Avaliações
  async logEvaluationCreate(evaluation) {
    return this.log({
      action: 'CREATE',
      entityName: 'Evaluation',
      entityId: evaluation.id,
      entityTitle: `${evaluation.clientName} - ${evaluation.formTitle || evaluation.evaluationType}`,
      module: 'Avaliações',
      details: { score: evaluation.score, status: evaluation.status },
      severity: 'info'
    });
  }

  async logEvaluationUpdate(evaluation, changedFields = []) {
    return this.log({
      action: 'UPDATE',
      entityName: 'Evaluation',
      entityId: evaluation.id,
      entityTitle: `${evaluation.clientName}`,
      module: 'Avaliações',
      details: { changedFields, newStatus: evaluation.status },
      severity: 'info'
    });
  }

  async logEvaluationDelete(evaluation) {
    return this.log({
      action: 'DELETE',
      entityName: 'Evaluation',
      entityId: evaluation.id,
      entityTitle: `${evaluation.clientName}`,
      module: 'Avaliações',
      details: { evaluationData: evaluation },
      severity: 'critical'
    });
  }

  async logEvaluationApprove(evaluation) {
    return this.log({
      action: 'APPROVE',
      entityName: 'Evaluation',
      entityId: evaluation.id,
      entityTitle: `${evaluation.clientName}`,
      module: 'Avaliações',
      severity: 'info'
    });
  }

  async logEvaluationReject(evaluation, reason) {
    return this.log({
      action: 'REJECT',
      entityName: 'Evaluation',
      entityId: evaluation.id,
      entityTitle: `${evaluation.clientName}`,
      module: 'Avaliações',
      details: { reason },
      severity: 'warning'
    });
  }

  // Ações de Usuários
  async logUserInvite(userEmail, tipoUsuario) {
    return this.log({
      action: 'INVITE_USER',
      entityName: 'User',
      entityTitle: userEmail,
      module: 'Administração',
      details: { tipoUsuario },
      severity: 'info'
    });
  }

  async logUserDeactivate(user) {
    return this.log({
      action: 'DEACTIVATE_USER',
      entityName: 'User',
      entityId: user.id,
      entityTitle: user.full_name || user.email,
      module: 'Administração',
      severity: 'warning'
    });
  }

  async logPermissionChange(user, oldPermissions, newPermissions) {
    return this.log({
      action: 'PERMISSION_CHANGE',
      entityName: 'User',
      entityId: user.id,
      entityTitle: user.full_name || user.email,
      module: 'Administração',
      details: { oldPermissions, newPermissions },
      severity: 'critical'
    });
  }

  // Ações Gerais
  async logExport(entityName, filters = {}, count = 0) {
    return this.log({
      action: 'EXPORT',
      entityName,
      module: 'Exportação',
      details: { filters, recordCount: count },
      severity: 'info'
    });
  }

  async logLogin() {
    return this.log({
      action: 'LOGIN',
      entityName: 'Session',
      module: 'Autenticação',
      severity: 'info'
    });
  }

  async logSync(syncResult) {
    return this.log({
      action: 'SYNC',
      entityName: 'Evaluation',
      module: 'Sincronização',
      details: syncResult,
      severity: syncResult.failed > 0 ? 'warning' : 'info'
    });
  }
}

// Singleton
const auditService = new AuditService();
export default auditService;