import React, { useState, useRef } from 'react';
import { Upload, X, ZoomIn, Loader2, CheckCircle2, MessageSquare, ThumbsUp, ThumbsDown, Clock, Save } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Criteria } from '@/entities/Criteria';
import { useToast } from '@/components/ui/use-toast';

const STATUS_CONFIG = {
  aprovado:   { label: 'Aprovado',    icon: ThumbsUp,   bg: 'bg-green-500',  border: 'border-green-400',  text: 'text-green-700',  light: 'bg-green-50' },
  reprovado:  { label: 'Reprovado',   icon: ThumbsDown, bg: 'bg-red-500',    border: 'border-red-400',    text: 'text-red-700',    light: 'bg-red-50' },
  em_analise: { label: 'Em Análise',  icon: Clock,      bg: 'bg-amber-500',  border: 'border-amber-400',  text: 'text-amber-700',  light: 'bg-amber-50' },
};

function AuditLightbox({ criterio, onClose, onSaved }) {
  const [status, setStatus] = useState(criterio.auditStatus || null);
  const [comment, setComment] = useState(criterio.auditComment || '');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setSaving(true);
    try {
      await Criteria.update(criterio.id, { ...criterio, auditStatus: status, auditComment: comment });
      toast({ title: 'Auditoria salva', variant: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      toast({ title: 'Erro ao salvar', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-[9999] flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b bg-slate-50 flex-shrink-0">
          <div>
            <h3 className="font-semibold text-slate-800 text-sm">{criterio.title}</h3>
            {criterio.description && <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{criterio.description}</p>}
          </div>
          <button className="p-1.5 rounded-full hover:bg-slate-200 transition-colors" onClick={onClose}>
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        {/* Imagem */}
        <div className="flex-1 overflow-auto bg-slate-900 min-h-0 flex items-center justify-center p-3">
          <img
            src={criterio.auditImageUrl}
            alt={criterio.title}
            className="max-w-full max-h-[50vh] object-contain rounded-lg shadow-lg"
          />
        </div>

        {/* Painel de auditoria */}
        <div className="px-5 py-4 space-y-3 flex-shrink-0">
          {/* Marcação de status */}
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">Status da Auditoria</p>
            <div className="flex gap-2">
              {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                const Icon = cfg.icon;
                const isActive = status === key;
                return (
                  <button
                    key={key}
                    onClick={() => setStatus(isActive ? null : key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-all ${
                      isActive
                        ? `${cfg.bg} text-white border-transparent shadow-md scale-105`
                        : `bg-white ${cfg.border} ${cfg.text} hover:${cfg.light}`
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comentário */}
          <div>
            <label className="text-xs font-medium text-slate-600 flex items-center gap-1 mb-1.5">
              <MessageSquare className="w-3.5 h-3.5" /> Comentário
            </label>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Adicione um comentário sobre esta auditoria..."
              rows={2}
              className="w-full text-sm border rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent placeholder:text-slate-400"
            />
          </div>

          {/* Ações */}
          <div className="flex justify-end gap-2 pt-1">
            <button className="px-4 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" onClick={onClose}>
              Cancelar
            </button>
            <button
              className="px-4 py-1.5 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CriterioFotoAuditoria({ criterio, onUpdated }) {
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const fileInputRef = useRef(null);
  const { toast } = useToast();

  const imageUrl = criterio.auditImageUrl;
  const auditStatus = criterio.auditStatus;
  const statusCfg = auditStatus ? STATUS_CONFIG[auditStatus] : null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Selecione uma imagem', variant: 'destructive' });
      return;
    }
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await Criteria.update(criterio.id, { ...criterio, auditImageUrl: file_url });
      toast({ title: 'Foto salva com sucesso', variant: 'success' });
      if (onUpdated) onUpdated();
    } catch (err) {
      toast({ title: 'Erro ao salvar foto', description: err.message, variant: 'destructive' });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemove = async (e) => {
    e.stopPropagation();
    if (!window.confirm('Remover a foto de auditoria?')) return;
    try {
      await Criteria.update(criterio.id, { ...criterio, auditImageUrl: null, auditStatus: null, auditComment: null });
      toast({ title: 'Foto removida' });
      if (onUpdated) onUpdated();
    } catch (err) {
      toast({ title: 'Erro ao remover foto', description: err.message, variant: 'destructive' });
    }
  };

  if (uploading) {
    return (
      <div className="flex items-center justify-center w-10 h-10">
        <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
      </div>
    );
  }

  if (imageUrl) {
    return (
      <>
        <div
          className={`relative w-10 h-10 rounded-md overflow-hidden border-2 cursor-pointer group ${statusCfg ? statusCfg.border : 'border-green-400'}`}
          onClick={() => setLightbox(true)}
          title="Ver / auditar foto"
        >
          <img src={imageUrl} alt="Auditoria" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
            <ZoomIn className="w-3.5 h-3.5 text-white" />
          </div>
          {/* Badge de status */}
          {statusCfg ? (
            <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full ${statusCfg.bg} flex items-center justify-center`}>
              {React.createElement(statusCfg.icon, { className: 'w-2.5 h-2.5 text-white' })}
            </div>
          ) : (
            <CheckCircle2 className="absolute bottom-0 right-0 w-3.5 h-3.5 text-green-400 bg-white rounded-full" />
          )}
          <button
            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
            onClick={handleRemove}
            title="Remover foto"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>

        {lightbox && (
          <AuditLightbox
            criterio={criterio}
            onClose={() => setLightbox(false)}
            onSaved={onUpdated}
          />
        )}
      </>
    );
  }

  return (
    <>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} capture="environment" />
      <button
        className="w-10 h-10 rounded-md border-2 border-dashed border-slate-300 hover:border-purple-400 hover:bg-purple-50 flex items-center justify-center transition-colors group"
        onClick={() => fileInputRef.current?.click()}
        title="Adicionar foto de auditoria"
      >
        <Upload className="w-3.5 h-3.5 text-slate-400 group-hover:text-purple-500" />
      </button>
    </>
  );
}