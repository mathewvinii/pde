import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch"; // Para Status Ativo/Inativo
import { Client } from '@/entities/Client';
import { Revenda } from '@/entities/Revenda'; // Para buscar nome e código da revenda
import { User } from '@/entities/User'; // Para buscar nomes de Gerente, Trade, etc.
import { PrioritizationMatrix } from '@/entities/PrioritizationMatrix'; // Nova entidade
import { Loader2, Save, X, MapPin, UserCheck, Building, Users as UsersIcon, Briefcase } from 'lucide-react'; // Adicionar ícones
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useFormPersistence } from '../hooks/useFormPersistence'; // Importar o novo hook

import { AlertCircle } from 'lucide-react';

const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

const CLIENT_STATUS_OPTIONS = [
    { value: 'ativo', label: 'Ativo' },
    { value: 'inativo', label: 'Inativo' },
    { value: 'prospeccao', label: 'Prospecção' }
];

const initialClientState = {
  companyName: '',
  fantasyName: '',
  channel: '', // Nome do canal FDS (Canal.nome)
  codeERP: '',
  codeBWHNK: '',
  state: '',
  city: '',
  address: '',
  revendaId: '', // ID da revenda
  resaleName: '', // Denormalized
  resaleCode: '', // Denormalized
  latitude: '',
  longitude: '',
  prioritizationMatrix: '', // Nome da Matriz de Priorização (PrioritizationMatrix.name)
  managerUserId: '',
  managerName: '', // Denormalized
  tradeUserId: '',
  tradeName: '', // Denormalized
  supervisorUserId: '',
  supervisorName: '', // Denormalized
  salespersonUserId: '',
  salespersonName: '', // Denormalized
  diaVisita: '',
  frequenciaVisita: '',
  status: 'ativo'
};


export default function ClientFormModal({ isOpen, onClose, client: existingClient, allRevendas, allCanalFDSNames, allUsers }) {
  const [client, setClient, clearPersistedClient] = useFormPersistence('newClientForm', initialClientState);
  const [isLoading, setIsLoading] = useState(false);
  const [prioritizationOptions, setPrioritizationOptions] = useState([]);
  const { toast } = useToast();
  const [hasRestoredData, setHasRestoredData] = useState(false);

  const loadPrioritizationMatrix = useCallback(async () => {
    try {
      const matrixData = await PrioritizationMatrix.filter({ status: 'ativo' });
      const sortedMatrix = matrixData.sort((a,b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
      setPrioritizationOptions(sortedMatrix);
    } catch (error) {
      console.error("Erro ao carregar Matriz de Priorização:", error);
      toast({ title: "Erro", description: "Não foi possível carregar as opções de priorização.", variant: "destructive" });
    }
  }, [toast]); // Added toast as a dependency

  useEffect(() => {
    if (isOpen) {
      // Se está editando um cliente existente, usa os dados dele
      if (existingClient) {
        setClient({
          ...initialClientState, // Garante que todos os campos sejam inicializados
          ...existingClient,
          latitude: existingClient.latitude != null ? String(existingClient.latitude) : '',
          longitude: existingClient.longitude != null ? String(existingClient.longitude) : '',
          revendaId: existingClient.revendaId || '', // Garante que revendaId não seja nulo
        });
        setHasRestoredData(false); // Não é dado restaurado, é edição
      } else {
        // Se está criando um novo cliente, verifica se há dados persistidos
        const savedRaw = localStorage.getItem('newClientForm');
        if (savedRaw) {
          const saved = JSON.parse(savedRaw);
          // Verifica se o formulário salvo não está vazio
          if (Object.values(saved).some(v => v !== '' && v !== null && (!Array.isArray(v) || v.length > 0))) {
            setClient(saved);
            setHasRestoredData(true);
            toast({
              title: "Dados restaurados",
              description: "Restauramos os dados do formulário que você estava preenchendo.",
              variant: "info",
            });
          } else {
            setClient(initialClientState);
            setHasRestoredData(false);
          }
        } else {
          setClient(initialClientState);
          setHasRestoredData(false);
        }
      }
      loadPrioritizationMatrix();
    }
  }, [isOpen, existingClient, setClient, toast, loadPrioritizationMatrix]); // Added loadPrioritizationMatrix as a dependency

  const handleChange = (e) => {
    const { name, value } = e.target;
    setClient(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setClient(prev => ({ ...prev, [name]: value }));
    if (name === 'revendaId' && value) {
      const selectedRevenda = allRevendas.find(r => r.id === value);
      if (selectedRevenda) {
        setClient(prev => ({
          ...prev,
          resaleName: selectedRevenda.name,
          resaleCode: selectedRevenda.code
        }));
      }
    } else if (name === 'revendaId' && !value) {
         setClient(prev => ({
          ...prev,
          resaleName: '',
          resaleCode: ''
        }));
    }

    // Denormalizar nomes dos usuários selecionados
    if (['managerUserId', 'tradeUserId', 'supervisorUserId', 'salespersonUserId'].includes(name) && value) {
        const selectedUser = allUsers.find(u => u.id === value);
        const nameField = name.replace('UserId', 'Name'); // e.g. managerUserId -> managerName
        if (selectedUser) {
            setClient(prev => ({...prev, [nameField]: selectedUser?.apelido || selectedUser?.full_name}));
        }
    } else if (['managerUserId', 'tradeUserId', 'supervisorUserId', 'salespersonUserId'].includes(name) && !value) {
        const nameField = name.replace('UserId', 'Name');
        setClient(prev => ({...prev, [nameField]: ''}));
    }
  };

  const handleStatusChange = (checked) => {
    setClient(prev => ({ ...prev, status: checked ? 'ativo' : 'inativo' }));
  };

  const handleClose = (refresh = false) => {
    if (!existingClient) { // Só limpa o cache se for um formulário de novo cliente
      clearPersistedClient();
    }
    setHasRestoredData(false);
    onClose(refresh);
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    // Validations
    if (!client.companyName.trim() || !client.fantasyName.trim() || !client.channel || !client.state || !client.city || !client.revendaId || !client.status || !client.codeERP) {
      toast({ title: "Campos Obrigatórios", description: "Preencha todos os campos obrigatórios (*).", variant: "warning" });
      setIsLoading(false);
      return;
    }

    const clientDataToSave = {
      ...client,
      latitude: client.latitude !== '' ? parseFloat(client.latitude) : null,
      longitude: client.longitude !== '' ? parseFloat(client.longitude) : null,
    };

    try {
      if (existingClient && existingClient.id) {
        await Client.update(existingClient.id, clientDataToSave);
        toast({ title: "Sucesso!", description: "Ponto de Venda atualizado.", variant: "success" });
      } else {
        await Client.create(clientDataToSave);
        toast({ title: "Sucesso!", description: "Novo Ponto de Venda cadastrado.", variant: "success" });
        clearPersistedClient(); // Limpa o cache após sucesso
      }
      handleClose(true); // Usa a nova função de fechar
    } catch (error) {
      console.error("Erro ao salvar Ponto de Venda:", error);
      toast({ title: "Erro ao Salvar", description: error.message || "Não foi possível salvar os dados.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const userOptions = allUsers.map(user => ({ value: user.id, label: user.apelido || user.full_name }));

  return (
    <Dialog open={isOpen} onOpenChange={() => handleClose(false)}>
      <DialogContent className="max-w-3xl h-[95vh] flex flex-col p-0 gap-0 bg-white rounded-xl shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <DialogTitle className="text-xl font-semibold text-slate-800">
            {existingClient ? 'Editar Ponto de Venda' : 'Novo Ponto de Venda'}
          </DialogTitle>
          <DialogDescription className="text-slate-500">
            {existingClient ? 'Atualize as informações do PDV.' : 'Preencha os dados para cadastrar um novo PDV.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 px-6 py-5">
            {hasRestoredData && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 bg-blue-50 border border-blue-200 text-blue-800 p-3 rounded-lg flex items-center gap-3 text-sm"
              >
                <AlertCircle className="h-5 w-5" />
                <span>Dados não salvos foram restaurados.</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="ml-auto text-blue-800 hover:bg-blue-100 h-auto p-1"
                  onClick={() => {
                    clearPersistedClient();
                    setHasRestoredData(false);
                    setClient(initialClientState); // Reset form state to initial
                    toast({ title: "Formulário limpo", description: "Os dados restaurados foram removidos.", variant: "success" });
                  }}
                >
                  Limpar formulário
                </Button>
              </motion.div>
            )}
            <div className="space-y-5">
              {/* Dados Cadastrais */}
              <Fieldset legend="Dados Cadastrais" icon={<Building size={20} className="text-purple-600"/>}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormItem label="Nome Fantasia" htmlFor="fantasyName" required>
                    <Input id="fantasyName" name="fantasyName" value={client.fantasyName} onChange={handleChange} placeholder="Ex: Supermercado Sol"/>
                  </FormItem>
                  <FormItem label="Razão Social" htmlFor="companyName" required>
                    <Input id="companyName" name="companyName" value={client.companyName} onChange={handleChange} placeholder="Ex: Supermercado Sol Ltda ME"/>
                  </FormItem>
                  <FormItem label="Código ERP" htmlFor="codeERP" required>
                    <Input id="codeERP" name="codeERP" value={client.codeERP} onChange={handleChange} placeholder="Código único do cliente no ERP"/>
                  </FormItem>
                  <FormItem label="Código BW HNK" htmlFor="codeBWHNK">
                    <Input id="codeBWHNK" name="codeBWHNK" value={client.codeBWHNK} onChange={handleChange} placeholder="Código do cliente no sistema BW HNK"/>
                  </FormItem>
                   <FormItem label="Canal FDS" htmlFor="channel" required>
                    <Select name="channel" value={client.channel} onValueChange={(val) => handleSelectChange('channel', val)}>
                      <SelectTrigger id="channel"><SelectValue placeholder="Selecione o Canal FDS" /></SelectTrigger>
                      <SelectContent>
                        {allCanalFDSNames.map(cName => <SelectItem key={cName} value={cName}>{cName}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                  <FormItem label="Revenda Vinculada" htmlFor="revendaId" required>
                    <Select name="revendaId" value={client.revendaId} onValueChange={(val) => handleSelectChange('revendaId', val)}>
                      <SelectTrigger id="revendaId"><SelectValue placeholder="Selecione a Revenda" /></SelectTrigger>
                      <SelectContent>
                        {allRevendas.map(r => <SelectItem key={r.id} value={r.id}>{r.name} ({r.code})</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                </div>
              </Fieldset>

              {/* Localização */}
              <Fieldset legend="Localização" icon={<MapPin size={20} className="text-purple-600"/>}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormItem label="Endereço Completo" htmlFor="address" required>
                    <Input id="address" name="address" value={client.address} onChange={handleChange} placeholder="Rua, Número, Bairro, Complemento"/>
                  </FormItem>
                   <FormItem label="Cidade" htmlFor="city" required>
                    <Input id="city" name="city" value={client.city} onChange={handleChange} placeholder="Ex: Salvador"/>
                  </FormItem>
                  <FormItem label="Estado (UF)" htmlFor="state" required>
                    <Select name="state" value={client.state} onValueChange={(val) => handleSelectChange('state', val)}>
                      <SelectTrigger id="state"><SelectValue placeholder="Selecione o Estado" /></SelectTrigger>
                      <SelectContent>
                        {UFS.map(uf => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                  <FormItem label="Latitude" htmlFor="latitude">
                    <Input id="latitude" name="latitude" type="number" step="any" value={client.latitude} onChange={handleChange} placeholder="Ex: -12.9714"/>
                  </FormItem>
                  <FormItem label="Longitude" htmlFor="longitude">
                    <Input id="longitude" name="longitude" type="number" step="any" value={client.longitude} onChange={handleChange} placeholder="Ex: -38.5014"/>
                  </FormItem>
                </div>
              </Fieldset>

              {/* Configurações e Responsáveis */}
              <Fieldset legend="Configurações e Responsáveis" icon={<UserCheck size={20} className="text-purple-600"/>}>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormItem label="Matriz de Priorização" htmlFor="prioritizationMatrix">
                      <Select name="prioritizationMatrix" value={client.prioritizationMatrix} onValueChange={(val) => handleSelectChange('prioritizationMatrix', val)}>
                        <SelectTrigger id="prioritizationMatrix"><SelectValue placeholder="Selecione a Prioridade" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="null">Nenhuma</SelectItem>
                          {prioritizationOptions.map(opt => (
                            <SelectItem key={opt.id} value={opt.name}>{opt.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                    <FormItem label="Dia de Visita" htmlFor="diaVisita">
                      <Select name="diaVisita" value={client.diaVisita || ""} onValueChange={(val) => handleSelectChange('diaVisita', val === "null" ? "" : val)}>
                        <SelectTrigger id="diaVisita"><SelectValue placeholder="Selecione o dia" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="null">Nenhum</SelectItem>
                          <SelectItem value="segunda">Segunda-feira</SelectItem>
                          <SelectItem value="terca">Terça-feira</SelectItem>
                          <SelectItem value="quarta">Quarta-feira</SelectItem>
                          <SelectItem value="quinta">Quinta-feira</SelectItem>
                          <SelectItem value="sexta">Sexta-feira</SelectItem>
                          <SelectItem value="sabado">Sábado</SelectItem>
                          <SelectItem value="domingo">Domingo</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                    <FormItem label="Frequência de Visita" htmlFor="frequenciaVisita">
                      <Select name="frequenciaVisita" value={client.frequenciaVisita || ""} onValueChange={(val) => handleSelectChange('frequenciaVisita', val === "null" ? "" : val)}>
                        <SelectTrigger id="frequenciaVisita"><SelectValue placeholder="Selecione a frequência" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="null">Nenhuma</SelectItem>
                          <SelectItem value="semanal">Semanal</SelectItem>
                          <SelectItem value="quinzenal">Quinzenal</SelectItem>
                          <SelectItem value="mensal">Mensal</SelectItem>
                          <SelectItem value="bipasse">Bipasse</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                    <div className="flex flex-col justify-center"> {/* Status */}
                        <Label className="text-sm font-medium text-slate-700 mb-1.5">Status do PDV</Label>
                        <div className="flex items-center space-x-2">
                            <Switch
                                id="status"
                                checked={client.status === 'ativo'}
                                onCheckedChange={handleStatusChange}
                            />
                            <span className={`text-sm font-medium ${client.status === 'ativo' ? 'text-green-600' : client.status === 'inativo' ? 'text-red-600' : 'text-yellow-600'}`}>
                                {CLIENT_STATUS_OPTIONS.find(s => s.value === client.status)?.label || client.status}
                            </span>
                        </div>
                         {client.status !== 'ativo' && client.status !== 'inativo' && ( // If status is prospeccao or other
                            <Select name="status" value={client.status} onValueChange={(val) => handleSelectChange('status', val)} className="mt-2">
                                <SelectTrigger id="status-select" className="h-9 text-xs"><SelectValue placeholder="Status"/></SelectTrigger>
                                <SelectContent>
                                {CLIENT_STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                    <UserSelect label="Gerente Responsável" name="managerUserId" value={client.managerUserId} options={userOptions} onChange={handleSelectChange} icon={<UsersIcon size={16} className="mr-2"/>}/>
                    <UserSelect label="Trade Marketing" name="tradeUserId" value={client.tradeUserId} options={userOptions} onChange={handleSelectChange} icon={<Briefcase size={16} className="mr-2"/>}/>
                    <UserSelect label="Supervisor" name="supervisorUserId" value={client.supervisorUserId} options={userOptions} onChange={handleSelectChange} icon={<UserCheck size={16} className="mr-2"/>}/>
                    <UserSelect label="Vendedor" name="salespersonUserId" value={client.salespersonUserId} options={userOptions} onChange={handleSelectChange} icon={<UserCheck size={16} className="mr-2"/>}/>
                 </div>
              </Fieldset>
            </div>
          </ScrollArea>

          <DialogFooter className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex-shrink-0">
            <Button type="button" variant="ghost" className="text-slate-700 hover:bg-slate-200" onClick={() => handleClose(false)}>Cancelar</Button>
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {existingClient ? 'Salvar Alterações' : 'Cadastrar PDV'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Componente auxiliar para Fieldset
const Fieldset = ({ legend, icon, children }) => (
  <fieldset className="border border-slate-200 p-4 rounded-lg bg-white shadow-sm">
    <legend className="px-2 text-sm font-semibold text-slate-600 flex items-center gap-2">
      {icon}{legend}
    </legend>
    {children}
  </fieldset>
);

// Componente auxiliar para FormItem
const FormItem = ({ label, htmlFor, required, children }) => (
  <div className="space-y-1">
    <Label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
      {label} {required && <span className="text-red-500">*</span>}
    </Label>
    <div className="mt-1">{children}</div>
  </div>
);

// Componente auxiliar para UserSelect
const UserSelect = ({ label, name, value, options, onChange, icon }) => (
  <FormItem label={label} htmlFor={name}>
    <Select name={name} value={value || ""} onValueChange={(val) => onChange(name, val === "null" ? null : val)}>
      <SelectTrigger id={name} className="flex items-center">
        {icon && <span className="text-slate-500">{icon}</span>}
        <SelectValue placeholder={`Selecione o ${label.toLowerCase().replace('responsável', '').trim()}`} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="null">Nenhum</SelectItem>
        {options.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
      </SelectContent>
    </Select>
  </FormItem>
);