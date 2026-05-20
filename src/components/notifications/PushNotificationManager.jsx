import { useEffect, useCallback, useRef } from 'react';
import { Notificacao } from '@/entities/Notificacao';
import { User } from '@/entities/User';
import { toast } from 'sonner';

/**
 * Hook para gerenciar notificações push/em tempo real
 */
export function usePushNotifications(enabled = true) {
  const lastCheckRef = useRef(Date.now());
  const notifiedIdsRef = useRef(new Set());
  const userIdRef = useRef(null);

  // Solicitar permissão para notificações do navegador
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      console.log('Este navegador não suporta notificações desktop');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }, []);

  // Enviar notificação push nativa do navegador
  const sendPushNotification = useCallback((title, options = {}) => {
    if (Notification.permission === 'granted') {
      const notification = new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        vibrate: [200, 100, 200],
        ...options
      });

      notification.onclick = () => {
        window.focus();
        if (options.url) {
          window.location.href = options.url;
        }
        notification.close();
      };

      // Auto-close após 5 segundos
      setTimeout(() => notification.close(), 5000);
    }
  }, []);

  // Mostrar toast com notificação in-app
  const showInAppNotification = useCallback((notificacao) => {
    const typeConfig = {
      tarefa_atribuida: { variant: 'info', icon: '📋' },
      tarefa_vencimento: { variant: 'warning', icon: '⏰' },
      avaliacao_status: { variant: 'success', icon: '✅' },
      material_novo: { variant: 'info', icon: '📦' },
      sistema: { variant: 'default', icon: '🔔' },
      ai_insight: { variant: 'info', icon: '🤖' },
      lembrete: { variant: 'warning', icon: '🔔' }
    };

    const config = typeConfig[notificacao.tipo] || typeConfig.sistema;

    toast(notificacao.titulo, {
      description: notificacao.mensagem,
      action: notificacao.link ? {
        label: 'Ver',
        onClick: () => window.location.href = notificacao.link
      } : undefined,
      duration: 6000
    });
  }, []);

  // Verificar novas notificações
  const checkNewNotifications = useCallback(async () => {
    if (!userIdRef.current) return;

    try {
      const recentNotifications = await Notificacao.filter({
        usuarioId: userIdRef.current,
        lida: false
      }, '-created_date', 5);

      for (const notif of recentNotifications) {
        // Evitar duplicatas
        if (notifiedIdsRef.current.has(notif.id)) continue;
        
        // Verificar se é recente (últimos 30 segundos)
        const createdAt = new Date(notif.created_date);
        if (Date.now() - createdAt.getTime() < 30000) {
          // Notificação in-app
          showInAppNotification(notif);

          // Notificação push do navegador (se permitido e app em background)
          if (document.hidden) {
            sendPushNotification(notif.titulo, {
              body: notif.mensagem,
              tag: notif.id,
              url: notif.link
            });
          }

          notifiedIdsRef.current.add(notif.id);
        }
      }
    } catch (error) {
      console.warn('Erro ao verificar notificações:', error);
    }
  }, [showInAppNotification, sendPushNotification]);

  // Criar notificação de insight de IA
  const notifyAIInsight = useCallback(async (titulo, mensagem, link = null) => {
    if (!userIdRef.current) return;

    try {
      await Notificacao.create({
        usuarioId: userIdRef.current,
        tipo: 'ai_insight',
        titulo,
        mensagem,
        prioridade: 'media',
        link
      });
    } catch (error) {
      console.error('Erro ao criar notificação de IA:', error);
    }
  }, []);

  // Inicialização
  useEffect(() => {
    if (!enabled) return;

    let intervalId;

    const init = async () => {
      try {
        const user = await User.me();
        userIdRef.current = user.id;
        
        // Solicitar permissão para notificações
        await requestPermission();

        // Polling a cada 30 segundos para novas notificações
        intervalId = setInterval(checkNewNotifications, 30000);

        // Verificar imediatamente
        checkNewNotifications();
      } catch (error) {
        console.warn('Erro ao inicializar notificações push:', error);
      }
    };

    init();

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [enabled, checkNewNotifications, requestPermission]);

  return {
    requestPermission,
    sendPushNotification,
    showInAppNotification,
    notifyAIInsight
  };
}

// Componente wrapper para usar no Layout
export default function PushNotificationManager({ children }) {
  usePushNotifications(true);
  return children;
}