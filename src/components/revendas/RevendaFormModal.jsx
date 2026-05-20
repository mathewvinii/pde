
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Revenda } from '@/entities/Revenda';
import { Client } from '@/entities/Client'; // Para atualizar clientes
import { Loader2, AlertTriangle, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { Checkbox } from "@/components/ui/checkbox"; // New import

const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

const RevendaFormModal = ({ isOpen, onClose, revenda }) => { // Kept original props, used const declaration
  const isEditing = !!revenda;

  // Initial form data including new fields
  const initialFormData = {
    name: '',
    code: '',
    state: '',
    status: 'ativa',
    gpsRequired: true,
    gpsToleranceRadius: 100, // New field
    observations: '',
    financialContactName: '', // New field
    financialContactEmail: '', // New field
    financialContactWhatsApp: '', // New field
  };

  const [formData, setFormData] = useState(initialFormData);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isEditing && revenda) {
      setFormData({
        name: revenda.name || '',
        code: revenda.code || '',
        state: revenda.state || '',
        status: revenda.status || 'ativa',
        gpsRequired: revenda.gpsRequired === false ? false : true, // Updated logic based on outline
        gpsToleranceRadius: revenda.gpsToleranceRadius || 100, // New field
        observations: revenda.observations || '',
        financialContactName: revenda.financialContactName || '', // New field
        financialContactEmail: revenda.financialContactEmail || '', // New field
        financialContactWhatsApp: revenda.financialContactWhatsApp || '', // New field
      });
    } else {
      setFormData(initialFormData); // Reset to initial state
    }
  }, [isEditing, revenda, isOpen]); // Re-run if isOpen changes to reset form properly

  // Renamed from handleInputChange to handleChange
  const handleChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) { setError('O nome da revenda é obrigatório.'); return false; }
    if (!formData.code.trim()) { setError('O código da revenda é obrigatório.'); return false; }
    if (!formData.state) { setError('O estado (UF) é obrigatório.'); return false; }
    return true;
  };

  const updateLinkedClients = async (revendaId, newGpsStatus, newRevendaName) => {
    try {
      const clientsToUpdate = await Client.filter({ revendaId: revendaId });
      const updates = [];
      for (const client of clientsToUpdate) {
        const updatePayload = {};
        let needsUpdate = false;
        if (client.gpsRequired !== newGpsStatus) {
          updatePayload.gpsRequired = newGpsStatus;
          needsUpdate = true;
        }
        if (client.resaleName !== newRevendaName) {
          updatePayload.resaleName = newRevendaName;
          needsUpdate = true;
        }
        if (needsUpdate) {
          updates.push(Client.update(client.id, updatePayload));
        }
      }
      if (updates.length > 0) {
        await Promise.all(updates);
        console.log(`${updates.length} clientes vinculados atualizados.`);
      }
    } catch (clientUpdateError) {
      console.error("Erro ao atualizar clientes vinculados:", clientUpdateError);
      setError(prev => prev ? `${prev} (Aviso: Falha ao atualizar clientes vinculados)` : "Aviso: Falha ao atualizar clientes vinculados");
    }
  };

  const handleSubmit = async (e) => { // Changed signature to accept event
    e.preventDefault(); // Prevent default form submission
    if (!validateForm()) return;
    
    setError(null);
    setSubmitting(true);
    
    try {
      let savedRevenda;
      const payload = {
        name: formData.name,
        code: formData.code,
        state: formData.state,
        status: formData.status,
        gpsRequired: formData.gpsRequired,
        gpsToleranceRadius: formData.gpsRequired ? formData.gpsToleranceRadius : null, // Set to null if GPS not required
        observations: formData.observations,
        financialContactName: formData.financialContactName,
        financialContactEmail: formData.financialContactEmail,
        financialContactWhatsApp: formData.financialContactWhatsApp,
      };

      if (isEditing) {
        savedRevenda = await Revenda.update(revenda.id, payload);
      } else {
        // Verificar se o código já existe para novas revendas
        const existingByCode = await Revenda.filter({ code: formData.code });
        if (existingByCode.length > 0) {
          setError('Já existe uma revenda com este código.');
          setSubmitting(false);
          return;
        }
        savedRevenda = await Revenda.create(payload);
      }
      
      // Atualizar clientes vinculados se nome ou gpsRequired mudou
      if (savedRevenda && ( (isEditing && (revenda.gpsRequired !== formData.gpsRequired || revenda.name !== formData.name)) || !isEditing) ) {
         await updateLinkedClients(savedRevenda.id, formData.gpsRequired, formData.name);
      }

      onClose(true); // Fechar com flag para atualizar a lista
    } catch (err) {
      console.error("Erro ao salvar revenda:", err);
      setError(err.message || 'Ocorreu um erro ao salvar. Por favor, tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !submitting) onClose(false); }}> {/* Kept original onOpenChange logic */}
      <DialogContent className="sm:max-w-[600px] bg-white rounded-xl shadow-2xl p-0"> {/* Updated max-width */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <DialogHeader className="p-6 pb-4 border-b border-slate-200"> {/* Updated padding */}
            <DialogTitle className="text-2xl font-semibold text-slate-800">
              {isEditing ? 'Editar Revenda' : 'Nova Revenda'}
            </DialogTitle>
            <DialogDescription className="text-slate-500">
              {isEditing ? 'Atualize os dados da revenda.' : 'Preencha os dados para cadastrar uma nova revenda.'}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} id="revenda-form" className="p-6 space-y-5 max-h-[70vh] overflow-y-auto"> {/* Added form tag, updated spacing */}
            {error && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-md text-sm flex items-start gap-2 shadow"
              >
                <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5 text-red-500" />
                <span>{error}</span>
              </motion.div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="name" className="font-medium text-slate-700">Nome da Revenda *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={e => handleChange('name', e.target.value)}
                placeholder="Ex: Revenda Matriz SP"
                disabled={submitting}
                className="py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="code" className="font-medium text-slate-700">Código da Revenda *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={e => handleChange('code', e.target.value)}
                  placeholder="Ex: REV-SP-001"
                  disabled={submitting || isEditing}
                  className={`py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg ${isEditing ? 'bg-slate-100 cursor-not-allowed' : ''}`}
                />
                 {isEditing && <p className="text-xs text-slate-500 italic">O código não pode ser alterado após a criação.</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="state" className="font-medium text-slate-700">Estado (UF) *</Label>
                <Select 
                  value={formData.state} 
                  onValueChange={value => handleChange('state', value)}
                  disabled={submitting}
                >
                  <SelectTrigger className="py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg h-auto">
                    <SelectValue placeholder="Selecione o estado" />
                  </SelectTrigger>
                  <SelectContent>
                    {UFS.map(uf => (
                      <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Status Switch (original element) */}
            <div className="space-y-2"> {/* Removed from grid to match outline layout for GPS section */}
                <Label className="font-medium text-slate-700">Status</Label>
                <div className="flex items-center space-x-2 p-3 border border-slate-300 rounded-lg">
                    <Switch
                    id="status"
                    checked={formData.status === 'ativa'}
                    onCheckedChange={checked => handleChange('status', checked ? 'ativa' : 'inativa')}
                    disabled={submitting}
                    />
                    <Label htmlFor="status" className={`cursor-pointer font-medium ${formData.status === 'ativa' ? 'text-green-600' : 'text-red-600'}`}>
                    {formData.status === 'ativa' ? 'Ativa' : 'Inativa'}
                    </Label>
                </div>
            </div>

            {/* New GPS Required Checkbox and Tolerance Input */}
            <div className="pt-2 space-y-4"> {/* New wrapper for GPS section */}
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="gpsRequired"
                        checked={formData.gpsRequired}
                        onCheckedChange={(checked) => handleChange('gpsRequired', checked)}
                        disabled={submitting}
                    />
                    <Label htmlFor="gpsRequired" className="text-sm font-medium text-slate-700 cursor-pointer">
                        GPS Obrigatório para Validação
                    </Label>
                </div>
                <p className="text-xs text-slate-500 -mt-2">Se marcado, exigirá que o usuário esteja próximo ao cliente para responder formulários.</p>
                
                {formData.gpsRequired && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="pl-2"
                    >
                        <div>
                        <Label htmlFor="gpsToleranceRadius" className="text-sm font-medium text-slate-700">Raio de Tolerância do GPS (metros)</Label>
                        <Input
                            id="gpsToleranceRadius"
                            type="number"
                            value={formData.gpsToleranceRadius}
                            onChange={(e) => handleChange('gpsToleranceRadius', e.target.value ? Number(e.target.value) : '')}
                            placeholder="Ex: 100"
                            className="mt-1 py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg"
                            min="1"
                            disabled={submitting}
                        />
                        <p className="text-xs text-slate-500 mt-1">Distância máxima permitida entre o usuário e o cliente. Padrão: 100 metros.</p>
                        </div>
                    </motion.div>
                )}
            </div>

            <div className="space-y-2 pt-2">
              <Label htmlFor="observations" className="font-medium text-slate-700">Observações Adicionais</Label>
              <Textarea
                id="observations"
                value={formData.observations}
                onChange={e => handleChange('observations', e.target.value)}
                placeholder="Informações relevantes sobre a revenda..."
                rows={3}
                disabled={submitting}
                className="py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg resize-y"
              />
            </div>

            {/* New financial contact fields */}
            <div className="space-y-4 pt-4 border-t border-slate-200 mt-6">
              <h3 className="text-lg font-semibold text-slate-800">Contato Financeiro</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="financialContactName" className="font-medium text-slate-700">Nome do Contato Financeiro</Label>
                  <Input
                    id="financialContactName"
                    value={formData.financialContactName}
                    onChange={e => handleChange('financialContactName', e.target.value)}
                    placeholder="Ex: João da Silva"
                    disabled={submitting}
                    className="py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="financialContactEmail" className="font-medium text-slate-700">Email do Contato Financeiro</Label>
                  <Input
                    id="financialContactEmail"
                    type="email"
                    value={formData.financialContactEmail}
                    onChange={e => handleChange('financialContactEmail', e.target.value)}
                    placeholder="Ex: financeiro@revenda.com"
                    disabled={submitting}
                    className="py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="financialContactWhatsApp" className="font-medium text-slate-700">WhatsApp do Contato Financeiro</Label>
                <Input
                  id="financialContactWhatsApp"
                  value={formData.financialContactWhatsApp}
                  onChange={e => handleChange('financialContactWhatsApp', e.target.value)}
                  placeholder="Ex: (XX) XXXXX-XXXX"
                  disabled={submitting}
                  className="py-3 px-4 text-base border-slate-300 focus:border-purple-500 focus:ring-purple-500 rounded-lg"
                />
              </div>
            </div>
          </form>
          
          <DialogFooter className="p-6 pt-4 border-t bg-slate-50 flex flex-col sm:flex-row sm:justify-end space-y-2 sm:space-y-0 sm:space-x-3"> {/* Updated padding */}
            <DialogClose asChild>
              <Button 
                variant="outline" 
                className="w-full sm:w-auto border-slate-300 text-slate-700 hover:bg-slate-100 py-2.5 rounded-md" 
                disabled={submitting}
              >
                Cancelar
              </Button>
            </DialogClose>
            <Button 
              type="submit" // Changed to type="submit"
              form="revenda-form" // Link to the form by its ID
              className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-300 py-2.5 rounded-md"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (isEditing ? 'Salvar Alterações' : 'Criar Revenda')}
            </Button>
          </DialogFooter>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};

export default RevendaFormModal;
