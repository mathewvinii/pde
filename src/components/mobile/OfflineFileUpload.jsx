import React, { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Camera, Image, X, Loader2, RotateCcw, FileText, 
  Upload, CloudOff, Cloud, Check, AlertCircle, Paperclip
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import offlineFileManager from '@/components/utils/offlineFileManager';
import { toast } from 'sonner';

/**
 * Componente de upload de arquivos com suporte offline
 * Suporta fotos e documentos (PDF, DOC, etc.)
 */
export default function OfflineFileUpload({ 
  onUploadComplete, 
  onUploadError,
  currentFileUrl = null,
  label = "Adicionar Arquivo",
  required = false,
  disabled = false,
  acceptTypes = "image/*,application/pdf,.doc,.docx",
  fileType = "any", // "image", "document", "any"
  evaluationId = null,
  questionId = null,
  showPreview = true,
  maxSizeMB = 10
}) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(currentFileUrl);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [uploadStatus, setUploadStatus] = useState(null); // 'pending', 'synced', 'error'
  const [localFileId, setLocalFileId] = useState(null);
  const [fileName, setFileName] = useState(null);
  const [fileTypeDetected, setFileTypeDetected] = useState(null);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listener para sincronização de arquivos
  useEffect(() => {
    if (!localFileId) return;
    
    const unsubscribe = offlineFileManager.addListener((event, data) => {
      if (event === 'file_uploaded' && data.fileId === localFileId) {
        setPreviewUrl(data.uploadedUrl);
        setUploadStatus('synced');
        if (onUploadComplete) {
          onUploadComplete(data.uploadedUrl);
        }
        toast.success('Arquivo sincronizado!');
      }
    });
    
    return unsubscribe;
  }, [localFileId, onUploadComplete]);

  const isImageFile = (file) => file.type.startsWith('image/');

  const handleFileSelect = async (file) => {
    if (!file) return;

    // Validar tamanho
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`Arquivo muito grande`, { description: `Máximo de ${maxSizeMB}MB.` });
      return;
    }

    const isImage = isImageFile(file);
    setFileName(file.name);
    setFileTypeDetected(isImage ? 'image' : 'document');

    // Preview local imediato
    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);
    setIsUploading(true);

    try {
      if (isOffline) {
        // Salvar localmente para sync posterior
        const result = await offlineFileManager.saveFileLocally(file, {
          evaluationId,
          questionId,
          originalName: file.name
        });
        
        setLocalFileId(result.fileId);
        setPreviewUrl(result.localUrl);
        setUploadStatus('pending');
        
        if (onUploadComplete) {
          onUploadComplete(result.localUrl, {
            isOffline: true,
            fileId: result.fileId,
            fileName: file.name
          });
        }
        
        toast.info('Arquivo salvo offline', { description: 'Será enviado ao reconectar.' });
      } else {
        // Upload imediato
        const result = await base44.integrations.Core.UploadFile({ file });
        setPreviewUrl(result.file_url);
        setUploadStatus('synced');
        
        if (onUploadComplete) {
          onUploadComplete(result.file_url, {
            isOffline: false,
            fileName: file.name
          });
        }
        
        toast.success('Arquivo enviado!');
      }
    } catch (error) {
      console.error('Erro ao processar arquivo:', error);
      
      // Fallback: salvar localmente em caso de erro
      try {
        const result = await offlineFileManager.saveFileLocally(file, {
          evaluationId,
          questionId,
          originalName: file.name,
          errorReason: error.message
        });
        
        setLocalFileId(result.fileId);
        setPreviewUrl(result.localUrl);
        setUploadStatus('pending');
        
        if (onUploadComplete) {
          onUploadComplete(result.localUrl, {
            isOffline: true,
            fileId: result.fileId,
            fileName: file.name
          });
        }
        
        toast.warning('Salvo localmente', { description: 'Envio automático quando possível.' });
      } catch (localError) {
        setPreviewUrl(null);
        setUploadStatus('error');
        
        if (onUploadError) {
          onUploadError(localError);
        }
        
        toast.error('Erro ao salvar arquivo');
      }
    } finally {
      setIsUploading(false);
      URL.revokeObjectURL(localPreview);
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    e.target.value = '';
  };

  const handleRemove = () => {
    setPreviewUrl(null);
    setFileName(null);
    setFileTypeDetected(null);
    setUploadStatus(null);
    setLocalFileId(null);
    
    if (onUploadComplete) {
      onUploadComplete(null);
    }
  };

  const openCamera = () => cameraInputRef.current?.click();
  const openFilePicker = () => fileInputRef.current?.click();

  const getAcceptAttribute = () => {
    if (fileType === 'image') return 'image/*';
    if (fileType === 'document') return 'application/pdf,.doc,.docx,.xls,.xlsx,.txt';
    return acceptTypes;
  };

  const StatusBadge = () => {
    if (!uploadStatus) return null;
    
    const configs = {
      pending: { icon: CloudOff, text: 'Pendente', className: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
      synced: { icon: Cloud, text: 'Sincronizado', className: 'bg-green-100 text-green-700 border-green-300' },
      error: { icon: AlertCircle, text: 'Erro', className: 'bg-red-100 text-red-700 border-red-300' }
    };
    
    const config = configs[uploadStatus];
    const Icon = config.icon;
    
    return (
      <Badge variant="outline" className={`text-xs ${config.className}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.text}
      </Badge>
    );
  };

  const renderPreview = () => {
    if (!previewUrl || !showPreview) return null;

    if (fileTypeDetected === 'image') {
      return (
        <div className="relative rounded-xl overflow-hidden border-2 border-purple-200 bg-slate-100">
          <img
            src={previewUrl}
            alt="Preview"
            className="w-full h-48 object-cover"
          />
          
          {isUploading && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <div className="text-white text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                <p className="text-sm">{isOffline ? 'Salvando...' : 'Enviando...'}</p>
              </div>
            </div>
          )}
          
          {!isUploading && (
            <div className="absolute top-2 right-2 flex gap-2">
              <StatusBadge />
              <Button
                size="sm"
                variant="secondary"
                onClick={openCamera}
                className="h-8 w-8 p-0 bg-white/90 hover:bg-white shadow-lg"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleRemove}
                className="h-8 w-8 p-0 shadow-lg"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      );
    }

    // Preview para documentos
    return (
      <div className="relative p-4 rounded-xl border-2 border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-100 rounded-lg">
            <FileText className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-slate-700 truncate">{fileName || 'Documento'}</p>
            <div className="flex items-center gap-2 mt-1">
              <StatusBadge />
            </div>
          </div>
          {!isUploading && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleRemove}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
        
        {isUploading && (
          <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{isOffline ? 'Salvando localmente...' : 'Enviando...'}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Inputs ocultos */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled || isUploading}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept={getAcceptAttribute()}
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      {/* Indicador offline */}
      {isOffline && (
        <div className="flex items-center gap-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-700">
          <CloudOff className="w-4 h-4" />
          <span>Modo offline - arquivos serão sincronizados ao reconectar</span>
        </div>
      )}

      {/* Preview ou botões */}
      {previewUrl ? (
        renderPreview()
      ) : (
        <div className="flex gap-3">
          {(fileType === 'image' || fileType === 'any') && (
            <Button
              type="button"
              variant="outline"
              onClick={openCamera}
              disabled={disabled || isUploading}
              className="flex-1 h-14 border-2 border-dashed border-purple-300 hover:border-purple-500 hover:bg-purple-50 transition-all"
            >
              {isUploading ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <Camera className="w-5 h-5 mr-2 text-purple-600" />
              )}
              <span className="text-purple-700 font-medium">Câmera</span>
            </Button>
          )}
          
          <Button
            type="button"
            variant="outline"
            onClick={openFilePicker}
            disabled={disabled || isUploading}
            className="flex-1 h-14 border-2 border-dashed border-slate-300 hover:border-slate-400 hover:bg-slate-50 transition-all"
          >
            {fileType === 'image' ? (
              <>
                <Image className="w-5 h-5 mr-2 text-slate-600" />
                <span className="text-slate-700 font-medium">Galeria</span>
              </>
            ) : fileType === 'document' ? (
              <>
                <FileText className="w-5 h-5 mr-2 text-slate-600" />
                <span className="text-slate-700 font-medium">Documento</span>
              </>
            ) : (
              <>
                <Paperclip className="w-5 h-5 mr-2 text-slate-600" />
                <span className="text-slate-700 font-medium">Arquivo</span>
              </>
            )}
          </Button>
        </div>
      )}

      {required && !previewUrl && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
          {label} obrigatório
        </p>
      )}
    </div>
  );
}