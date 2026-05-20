import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, Image, X, Loader2, RotateCcw } from 'lucide-react';
import { UploadFile } from "@/integrations/Core";
import { toast } from 'sonner';
import { compressImageWithPreview } from '@/utils/imageCompression';

export default function MobileCameraUpload({ 
  onUploadComplete, 
  onUploadError,
  currentPhotoUrl = null,
  label = "Adicionar Foto",
  required = false,
  disabled = false,
  photoSource = 'both' // 'camera' | 'gallery' | 'both'
}) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(currentPhotoUrl);

  const handleCapture = async (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Arquivo inválido', { description: 'Selecione uma imagem.' });
      return;
    }

    setIsUploading(true);
    try {
      // Comprimir primeiro — preview já é do arquivo comprimido, sem manter o original na RAM
      const { compressedFile, previewUrl: localPreview } = await compressImageWithPreview(file);
      setPreviewUrl(localPreview);

      const result = await UploadFile({ file: compressedFile });

      // Liberar URL local após upload bem-sucedido
      URL.revokeObjectURL(localPreview);
      setPreviewUrl(result.file_url);

      if (onUploadComplete) onUploadComplete(result.file_url);
      toast.success('Foto enviada!');
    } catch (error) {
      console.error('Erro ao enviar foto:', error);
      setPreviewUrl(null);
      if (onUploadError) onUploadError(error);
      toast.error('Erro ao enviar', { description: 'Tente novamente.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleCapture(file);
    e.target.value = ''; // Reset para permitir selecionar o mesmo arquivo
  };

  const handleRemovePhoto = () => {
    setPreviewUrl(null);
    if (onUploadComplete) {
      onUploadComplete(null);
    }
  };

  const openCamera = () => {
    cameraInputRef.current?.click();
  };

  const openGallery = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      {/* Inputs ocultos */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      {/* Preview da imagem */}
      {previewUrl ? (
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
                <p className="text-sm">Enviando...</p>
              </div>
            </div>
          )}
          
          {!isUploading && (
            <div className="absolute top-2 right-2 flex gap-2">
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
                onClick={handleRemovePhoto}
                className="h-8 w-8 p-0 shadow-lg"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* Botões de ação */
        <div className="flex gap-3">
          {(photoSource === 'camera' || photoSource === 'both') && (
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
          
          {(photoSource === 'gallery' || photoSource === 'both') && (
            <Button
              type="button"
              variant="outline"
              onClick={openGallery}
              disabled={disabled || isUploading}
              className="flex-1 h-14 border-2 border-dashed border-slate-300 hover:border-slate-400 hover:bg-slate-50 transition-all"
            >
              {isUploading ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <Image className="w-5 h-5 mr-2 text-slate-600" />
              )}
              <span className="text-slate-700 font-medium">Galeria</span>
            </Button>
          )}
        </div>
      )}

      {required && !previewUrl && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
          Foto obrigatória
        </p>
      )}
    </div>
  );
}