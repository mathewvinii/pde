import React from 'react';
import { Switch } from "@/components/ui/switch";
import { Camera, AlertTriangle, DollarSign, Check, ImageIcon } from 'lucide-react';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const CriteriaItem = React.memo(function CriteriaItem({ 
  criteria, 
  value = {}, 
  onToggle, 
  onImageUpload, 
  isUploading, 
  onMarketPriceChange, 
  presencaValue 
}) {
  const fileInputRef = React.useRef(null);

  const handleSwitchChange = () => onToggle(criteria.id);

  const handleCapturePhoto = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file && onImageUpload) onImageUpload(criteria.id, file);
  };

  const hasPhoto = !!value?.image_url;
  const isCompleted = value?.is_completed;

  // Critério de PREÇO vinculado
  const isPrecoCriteria = criteria.pillar === 'PREÇO' && criteria.linkedPresencaCriteriaId;
  const presencaCompletaComFoto = isPrecoCriteria && presencaValue?.is_completed && !!presencaValue?.image_url;

  // Validações
  const showPrecoError = presencaCompletaComFoto && (!value?.market_price || value.market_price === '');
  const isPhotoRequired = criteria.imageRequired && isCompleted;
  const showPhotoError = (isPhotoRequired && !hasPhoto) || (presencaCompletaComFoto && !hasPhoto);

  return (
    <div className={cn(
      "bg-white rounded-2xl border-2 p-4 transition-all",
      isCompleted 
        ? "border-green-200 shadow-sm" 
        : "border-slate-100",
      (showPhotoError || showPrecoError) && "border-red-200"
    )}>
      {/* Header: Título + Switch */}
      <div className="flex items-start gap-3">
        {/* Indicador visual */}
        <div className={cn(
          "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors",
          isCompleted 
            ? "bg-green-100" 
            : "bg-slate-100"
        )}>
          {isCompleted ? (
            <Check className="w-4 h-4 text-green-600" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-slate-300" />
          )}
        </div>

        {/* Conteúdo */}
        <div className="flex-1 min-w-0">
          <h3 className={cn(
            "text-sm font-semibold leading-snug",
            isCompleted ? "text-green-700" : "text-slate-800"
          )}>
            {criteria.title}
          </h3>
          {criteria.description && (
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {criteria.description}
            </p>
          )}
        </div>

        {/* Toggle */}
        <Switch
          checked={isCompleted || false}
          onCheckedChange={handleSwitchChange}
          className="shrink-0 data-[state=checked]:bg-green-500"
        />
      </div>

      {/* Input de arquivo oculto */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Campo de Preço (para critérios de PREÇO) */}
      {isPrecoCriteria && (
        <div className="mt-4 ml-11">
          <div className={cn(
            "flex items-center gap-2 rounded-xl px-3 py-2.5 border",
            showPrecoError
              ? "bg-red-50 border-red-200"
              : "bg-purple-50 border-purple-100"
          )}>
            <DollarSign className={cn(
              "h-4 w-4 shrink-0",
              showPrecoError ? "text-red-500" : "text-purple-500"
            )} />
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder={presencaCompletaComFoto ? "Preço obrigatório*" : "Preço no mercado (R$)"}
              value={value?.market_price ?? ''}
              onChange={e => onMarketPriceChange?.(criteria.id, e.target.value)}
              className={cn(
                "border-0 bg-transparent p-0 h-auto text-sm font-medium focus-visible:ring-0",
                showPrecoError 
                  ? "text-red-700 placeholder:text-red-400" 
                  : "text-purple-700 placeholder:text-purple-400"
              )}
            />
          </div>
          {showPrecoError && (
            <p className="flex items-center gap-1 text-red-500 text-xs mt-1.5 ml-1">
              <AlertTriangle className="h-3 w-3" />
              Preço obrigatório para este item
            </p>
          )}
          {presencaCompletaComFoto && !showPrecoError && (
            <p className="text-xs text-purple-600 mt-1.5 ml-1">
              Item de presença confirmado — preenchimento obrigatório
            </p>
          )}
        </div>
      )}

      {/* Seção de Foto */}
      {(criteria.imageRequired || isCompleted || presencaCompletaComFoto) && (
        <div className="mt-4 ml-11">
          {hasPhoto ? (
            <div className="flex items-center gap-3">
              <div className="relative group">
                <img
                  src={value.image_url}
                  alt="Foto capturada"
                  className="w-14 h-14 object-cover rounded-xl border-2 border-green-200 cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => window.open(value.image_url, '_blank')}
                />
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 h-8 px-3 rounded-lg"
                onClick={() => onImageUpload?.(criteria.id, null)}
              >
                Remover foto
              </Button>
            </div>
          ) : (
            <Button
              variant={showPhotoError ? "destructive" : "outline"}
              size="sm"
              disabled={(!isCompleted && !presencaCompletaComFoto) || isUploading}
              onClick={handleCapturePhoto}
              className={cn(
                "h-10 px-4 rounded-xl text-xs font-medium gap-2",
                !showPhotoError && "border-purple-200 text-purple-700 hover:bg-purple-50"
              )}
            >
              {isUploading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  {presencaCompletaComFoto ? "Foto do Preço*" : "Tirar Foto"}
                </>
              )}
            </Button>
          )}
          
          {showPhotoError && !hasPhoto && (
            <p className="flex items-center gap-1 text-red-500 text-xs mt-2">
              <AlertTriangle className="h-3 w-3" />
              {isPrecoCriteria ? "Foto do preço obrigatória" : "Foto obrigatória para este item"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.criteria.id === nextProps.criteria.id &&
    prevProps.criteria.title === nextProps.criteria.title &&
    prevProps.criteria.imageRequired === nextProps.criteria.imageRequired &&
    prevProps.criteria.pillar === nextProps.criteria.pillar &&
    prevProps.value?.is_completed === nextProps.value?.is_completed &&
    prevProps.value?.image_url === nextProps.value?.image_url &&
    prevProps.value?.market_price === nextProps.value?.market_price &&
    prevProps.isUploading === nextProps.isUploading &&
    prevProps.presencaValue?.is_completed === nextProps.presencaValue?.is_completed &&
    prevProps.presencaValue?.image_url === nextProps.presencaValue?.image_url
  );
});

export default CriteriaItem;