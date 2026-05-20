import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { User } from '@/entities/User';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  UserIcon, Mail, Phone, Shield, Camera,
  Loader2, Trash2, RefreshCw, CloudOff, Cloud, WifiOff, Briefcase, Database
} from 'lucide-react';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import Avatar from '../components/ui/Avatar';
import { usePendingSync } from '../components/hooks/usePendingSync';
import offlineCacheManager from '../components/utils/offlineCacheManager';
import dbManager from '../components/utils/indexedDBManager';
import { useAuth } from '@/lib/AuthContext';

const AchievementsPanel = lazy(() => import('../components/gamification/AchievementsPanel'));

// ─── InfoRow enterprise ───────────────────────────────────────────
function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 last:border-0">
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: '#EFF6FF', color: '#2563EB' }}
      >
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-[13px] font-medium text-slate-800 truncate mt-0.5">{value || 'Não informado'}</p>
      </div>
    </div>
  );
}

// ─── SectionCard enterprise ───────────────────────────────────────
function SectionCard({ icon: Icon, title, children, headerRight }) {
  return (
    <div className="bg-white border border-slate-200 rounded-[10px] shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && (
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center"
              style={{ background: '#EFF6FF', color: '#2563EB' }}
            >
              <Icon className="w-3.5 h-3.5" />
            </div>
          )}
          <h3 className="text-[13px] font-semibold text-slate-700">{title}</h3>
        </div>
        {headerRight}
      </div>
      {children}
    </div>
  );
}

export default function Perfil() {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formData, setFormData] = useState({ telefone: '', apelido: '' });
  const [cacheStats, setCacheStats] = useState(null);
  const [isLoadingCacheStats, setIsLoadingCacheStats] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const { pendingCount, isSyncing, syncAll, isOnline } = usePendingSync();
  const { refreshUser } = useAuth();

  const loadCacheStats = useCallback(async () => {
    setIsLoadingCacheStats(true);
    try {
      const stats = await offlineCacheManager.getCacheStats();
      setCacheStats(stats);
    } catch (err) {
      console.error('Erro ao carregar estatísticas de cache:', err);
    } finally {
      setIsLoadingCacheStats(false);
    }
  }, []);

  const loadUserData = useCallback(async () => {
    try {
      const user = await User.me();
      setUserData(user);
      setFormData({ telefone: user.telefone || '', apelido: user.apelido || '' });
    } catch (error) {
      toast.error('Não foi possível carregar seus dados.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUserData();
    loadCacheStats();
  }, [loadUserData, loadCacheStats]);

  const handleClearCache = async () => {
    setIsClearingCache(true);
    try {
      await dbManager.clearAll();
      setCacheStats(null);
      toast.success('Todos os dados em cache foram removidos.');
      await loadCacheStats();
    } catch (err) {
      toast.error('Não foi possível limpar o cache.');
    } finally {
      setIsClearingCache(false);
    }
  };

  const handleSyncNow = async () => {
    if (!isOnline) {
      toast.error('Você precisa estar online para sincronizar.');
      return;
    }
    const result = await syncAll();
    if (result.success) {
      toast.success(`${result.synced} avaliação(ões) sincronizada(s).`);
    } else {
      toast.warning(`${result.synced} sincronizada(s), ${result.failed} falha(s).`);
    }
  };

  const handleAvatarUpload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione apenas arquivos de imagem.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Arquivo muito grande. Máximo 5MB.');
      return;
    }
    setUploadingAvatar(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      await User.updateMyUserData({ avatarUrl: result.file_url });
      setUserData(prev => ({ ...prev, avatarUrl: result.file_url }));
      await refreshUser();
      toast.success('Foto de perfil atualizada!');
    } catch (error) {
      toast.error('Não foi possível atualizar a foto.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setSaving(true);
    try {
      await User.updateMyUserData({ avatarUrl: null });
      setUserData(prev => ({ ...prev, avatarUrl: null }));
      await refreshUser();
      toast.success('Foto de perfil removida.');
    } catch (error) {
      toast.error('Não foi possível remover a foto.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await User.updateMyUserData(formData);
      setUserData(prev => ({ ...prev, ...formData }));
      await refreshUser();
      toast.success('Informações salvas com sucesso!');
    } catch (error) {
      toast.error('Não foi possível atualizar o perfil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#F5F7FA' }}>
        <Loader2 className="w-7 h-7 animate-spin" style={{ color: '#2563EB' }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#F5F7FA' }}>

      {/* ── Header enterprise ── */}
      <div
        className="px-5 py-5 mb-5"
        style={{
          background: '#ffffff',
          borderBottom: '1px solid hsl(216 18% 91%)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <Avatar user={userData} size="lg" />
            <button
              onClick={() => document.getElementById('avatar-upload').click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-md transition-opacity hover:opacity-90"
              style={{ background: '#2563EB' }}
            >
              {uploadingAvatar
                ? <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
                : <Camera className="w-3.5 h-3.5 text-white" />
              }
            </button>
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              onChange={(e) => handleAvatarUpload(e.target.files[0])}
              className="hidden"
            />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Meu Perfil</p>
            <h1 className="text-[1.125rem] font-bold text-slate-900 leading-tight truncate" style={{ letterSpacing: '-0.02em' }}>
              {userData?.apelido || userData?.full_name?.split(' ')[0] || 'Usuário'}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border"
                style={{ background: '#EFF6FF', color: '#2563EB', borderColor: '#BFDBFE' }}
              >
                <Shield className="w-3 h-3" />
                {userData?.tipo_usuario || 'Usuário'}
              </span>
              {userData?.cargo && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                  <Briefcase className="w-3 h-3" />
                  {userData.cargo}
                </span>
              )}
            </div>
          </div>

          {userData?.avatarUrl && (
            <button
              onClick={handleRemoveAvatar}
              disabled={saving}
              className="p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors border border-red-100 flex-shrink-0"
              title="Remover foto"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Conteúdo ── */}
      <div className="max-w-2xl mx-auto px-4 pb-28 space-y-4">

        {/* Conquistas */}
        <Suspense fallback={<div className="bg-white border border-slate-200 rounded-[10px] h-20 animate-pulse" />}>
          <AchievementsPanel userId={userData?.id} userName={userData?.full_name} />
        </Suspense>

        {/* Formulário de contato */}
        <SectionCard icon={UserIcon} title="Informações de Contato">
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <UserIcon className="w-3 h-3" />
                Apelido
              </Label>
              <Input
                id="apelido"
                type="text"
                placeholder="Como prefere ser chamado"
                value={formData.apelido}
                onChange={(e) => setFormData(prev => ({ ...prev, apelido: e.target.value }))}
                className="h-9 border-slate-200 rounded-lg text-[13px]"
              />
              <p className="text-[11px] text-slate-400">Exibido em filtros e relatórios</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-3 h-3" />
                Telefone
              </Label>
              <Input
                id="telefone"
                type="tel"
                placeholder="(11) 99999-9999"
                value={formData.telefone}
                onChange={(e) => setFormData(prev => ({ ...prev, telefone: e.target.value }))}
                className="h-9 border-slate-200 rounded-lg text-[13px]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full h-9 flex items-center justify-center gap-2 text-white text-[13px] font-semibold rounded-lg transition-opacity disabled:opacity-50"
              style={{ background: '#2563EB' }}
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </form>
        </SectionCard>

        {/* Dados da conta (somente leitura) */}
        <SectionCard icon={Shield} title="Dados da Conta">
          <div>
            <InfoRow icon={UserIcon} label="Nome Completo" value={userData?.full_name} />
            <InfoRow icon={Mail} label="E-mail" value={userData?.email} />
            <InfoRow icon={Shield} label="Tipo de Usuário" value={userData?.tipo_usuario} />
          </div>
        </SectionCard>

        {/* Dados Offline */}
        <SectionCard
          icon={Database}
          title="Dados Offline"
          headerRight={
            <span
              className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-md border ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-600 border-red-200'
              }`}
            >
              {isOnline ? 'Online' : 'Offline'}
            </span>
          }
        >
          <div className="p-4 space-y-3">
            {/* Status conexão */}
            <div className="flex items-center gap-3 p-3 rounded-lg border" style={{ background: '#F9FAFB', borderColor: '#E5E7EB' }}>
              {isOnline
                ? <Cloud className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                : <WifiOff className="w-4 h-4 text-red-500 flex-shrink-0" />
              }
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-slate-700">
                  {isOnline ? 'Conectado à internet' : 'Sem conexão'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {isOnline ? 'Dados sincronizados com o servidor' : 'Usando dados salvos localmente'}
                </p>
              </div>
            </div>

            {/* Pendentes */}
            {pendingCount > 0 && (
              <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <CloudOff className="w-4 h-4 text-amber-600" />
                  <span className="text-[13px] font-medium text-amber-800">
                    {pendingCount} avaliação(ões) pendente(s)
                  </span>
                </div>
                <button
                  onClick={handleSyncNow}
                  disabled={!isOnline || isSyncing}
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-white px-3 py-1.5 rounded-md transition-opacity disabled:opacity-50"
                  style={{ background: '#d97706' }}
                >
                  {isSyncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  Sincronizar
                </button>
              </div>
            )}

            {/* Cache */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-slate-400" />
                <div>
                  <p className="text-[13px] font-medium text-slate-700">Cache Local</p>
                  <p className="text-[11px] text-slate-400">Dados salvos para uso offline</p>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={loadCacheStats}
                  disabled={isLoadingCacheStats}
                  className="p-2 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                >
                  {isLoadingCacheStats
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <RefreshCw className="w-3.5 h-3.5" />
                  }
                </button>
                <button
                  onClick={handleClearCache}
                  disabled={isClearingCache}
                  className="p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors border border-red-100"
                >
                  {isClearingCache
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <Trash2 className="w-3.5 h-3.5" />
                  }
                </button>
              </div>
            </div>

            {/* Stats de cache */}
            {cacheStats && (
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(cacheStats).map(([key, value]) => (
                  <div
                    key={key}
                    className={`p-3 rounded-lg text-center border ${
                      value.hasData
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      {key.replace(/_/g, ' ')}
                    </p>
                    <p className={`text-[13px] font-bold mt-0.5 ${
                      value.hasData ? 'text-emerald-700' : 'text-slate-400'
                    }`}>
                      {value.hasData ? `${value.itemCount} itens` : 'Vazio'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>

      </div>
    </div>
  );
}