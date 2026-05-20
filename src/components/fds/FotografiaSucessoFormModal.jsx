import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
// Removido: import { FotografiaSucesso } from '@/entities/FotografiaSucesso';
import { Loader2, Save, AlertTriangle } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Adicionado AlertTitle

export default function FotografiaSucessoFormModal({ 
  isOpen, 
  onClose, 
  onSavePrograma, // Nome da prop atualizado
  programa, // Nome da prop atualizado
  canais, 
  estados = [] // Default para array vazio
}) {
  const isEditing = !!(programa && programa.id);
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    canalId: '',
    canalNome: '',
    estado: '',
    descricaoGeral: '',
    status: 'ativo',
    maxPontosPorPilar: { PRESENÇA: 0, POSICIONAMENTO: 0, VISIBILIDADE: 0, PREÇO: 0 },
  });
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      if (programa) {
        setFormData({
          canalId: programa.canalId || '',
          canalNome: programa.canalNome || '',
          estado: programa.estado || '',
          descricaoGeral: programa.descricaoGeral || '',
          status: programa.status || 'ativo',
          maxPontosPorPilar: programa.maxPontosPorPilar || { PRESENÇA: 0, POSICIONAMENTO: 0, VISIBILIDADE: 0, PREÇO: 0 },
        });
      } else {
        setFormData({
          canalId: '',
          canalNome: '',
          estado: '',
          descricaoGeral: '',
          status: 'ativo',
          maxPontosPorPilar: { PRESENÇA: 0, POSICIONAMENTO: 0, VISIBILIDADE: 0, PREÇO: 0 },
        });
      }
      setError(null); // Limpar erros ao abrir/reabrir
    }
  }, [isOpen, programa]);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'canalId' && value) {
      const canalSelecionado = canais.find(canal => canal.id === value);
      if (canalSelecionado) {
        setFormData(prev => ({ ...prev, canalNome: canalSelecionado.nome }));
      }
    }
  };

  const validarFormulario = () => {
    if (!formData.canalId) return "Selecione um canal.";
    if (!formData.estado) return "Selecione um estado (UF).";
    if (!formData.descricaoGeral.trim()) return "A descrição do programa FDS é obrigatória.";
    
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validarFormulario();
    if (validationError) {
      setError(validationError);
      toast({ title: "Erro de Validação", description: validationError, variant: "destructive" });
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // A lógica de create/update será feita pelo onSavePrograma passado pelo pai
      await onSavePrograma(formData); 
      
      toast({ 
        title: "Sucesso!", 
        description: `Programa FDS ${isEditing ? 'atualizado' : 'criado'} com sucesso.`, 
        variant: "success" 
      });
      onClose(true); // Fechar e sinalizar para recarregar dados
    } catch (err) {
      console.error("Erro ao salvar programa FDS:", err);
      const errorMessage = err.message || "Ocorreu um erro desconhecido.";
      setError(`Erro ao salvar: ${errorMessage}`);
      toast({ 
        title: "Erro ao Salvar", 
        description: errorMessage, 
        variant: "destructive" 
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && onClose(false)}>
      <DialogContent className="sm:max-w-md bg-white rounded-xl shadow-2xl">
        <DialogHeader className="p-6 border-b border-slate-200">
          <DialogTitle className="text-2xl font-semibold text-slate-800">
            {isEditing ? 'Editar Programa FDS' : 'Novo Programa de Fotografia de Sucesso'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Erro de Validação</AlertTitle> {/* Adicionado AlertTitle */}
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="canalId">Canal <span className="text-red-500">*</span></Label>
              <Select 
                value={formData.canalId} 
                onValueChange={(value) => handleInputChange('canalId', value)}
                disabled={isEditing} // Não permitir alterar canal na edição
              >
                <SelectTrigger id="canalId" className="w-full">
                  <SelectValue placeholder="Selecione um canal" />
                </SelectTrigger>
                <SelectContent>
                  {(canais || []).map(canal => (
                    <SelectItem key={canal.id} value={canal.id}>{canal.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isEditing && (
                <p className="text-xs text-slate-500">O canal não pode ser alterado após a criação.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="estado">Estado (UF) <span className="text-red-500">*</span></Label>
              <Select 
                value={formData.estado} 
                onValueChange={(value) => handleInputChange('estado', value)}
                disabled={isEditing} // Não permitir alterar estado na edição
              >
                <SelectTrigger id="estado" className="w-full">
                  <SelectValue placeholder="Selecione o estado" />
                </SelectTrigger>
                <SelectContent>
                  {(estados || []).map(estado => ( // Adicionado fallback para estados
                    <SelectItem key={estado} value={estado}>{estado}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isEditing && (
                <p className="text-xs text-slate-500">O estado não pode ser alterado após a criação.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="descricaoGeral">Descrição do Programa FDS <span className="text-red-500">*</span></Label>
              <Textarea
                id="descricaoGeral"
                value={formData.descricaoGeral}
                onChange={(e) => handleInputChange('descricaoGeral', e.target.value)}
                placeholder="Ex: FDS Bar A/B Verão 2024 Bahia"
                className="resize-none h-20"
              />
            </div>

            <div className="space-y-2">
              <Label className="font-semibold text-slate-700">Pontuação máxima por pilar</Label>
              <p className="text-xs text-slate-500">Defina o teto de pontos para cada pilar (0 = sem limite definido)</p>
              <div className="grid grid-cols-2 gap-3">
                {['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'].map(pilar => (
                  <div key={pilar} className="space-y-1">
                    <Label className="text-xs text-slate-600">{pilar}</Label>
                    <Input
                      type="number"
                      min="0"
                      value={formData.maxPontosPorPilar?.[pilar] || 0}
                      onChange={e => setFormData(prev => ({
                        ...prev,
                        maxPontosPorPilar: { ...prev.maxPontosPorPilar, [pilar]: parseInt(e.target.value) || 0 }
                      }))}
                      className="h-8 text-sm"
                      placeholder="0"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="status"
                checked={formData.status === 'ativo'}
                onCheckedChange={(checked) => handleInputChange('status', checked ? 'ativo' : 'inativo')}
              />
              <Label htmlFor="status">{formData.status === 'ativo' ? 'Ativo' : 'Inativo'}</Label>
            </div>
          </div>
          
          <DialogFooter className="p-6 border-t border-slate-200 bg-slate-50 flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => onClose(false)}
              disabled={submitting}
              className="border-slate-300 text-slate-700"
            >
              Cancelar
            </Button>
            <Button 
              type="submit"
              disabled={submitting}
              className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isEditing ? 'Atualizar' : 'Criar Programa'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}