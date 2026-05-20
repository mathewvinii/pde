
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import {
  DollarSign,
  Loader2,
  Save,
  X,
  Plus,
  Phone,
  Mail,
  User,
  Edit,
  Check
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PaymentRecord } from '@/entities/PaymentRecord';
import { Revenda } from '@/entities/Revenda';

// Componente para o formulário de novo pagamento
const NewPaymentForm = ({ revenda, activeUsersCount, onSave, onCancel, isSaving }) => {
  
  const [paymentData, setPaymentData] = useState({
    monthReference: '',
    amountPaid: '',
    numberOfLicensesBilled: activeUsersCount || 0,
    valuePerLicenseBilled: revenda?.licenseValuePerUser || 0,
    paymentMethod: 'PIX',
    notes: ''
  });

  useEffect(() => {
    setPaymentData(prev => ({
        ...prev,
        numberOfLicensesBilled: activeUsersCount || 0,
        valuePerLicenseBilled: revenda?.licenseValuePerUser || 0,
    }));
  }, [revenda, activeUsersCount]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPaymentData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSelectChange = (name, value) => {
     setPaymentData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!paymentData.monthReference || !paymentData.amountPaid) {
      alert("Mês de Referência e Valor Pago são obrigatórios.");
      return;
    }
    onSave({
        ...paymentData,
        amountPaid: parseFloat(paymentData.amountPaid),
        numberOfLicensesBilled: parseInt(paymentData.numberOfLicensesBilled),
        valuePerLicenseBilled: parseFloat(paymentData.valuePerLicenseBilled)
    });
  };

  const expectedTotal = (paymentData.numberOfLicensesBilled || 0) * (paymentData.valuePerLicenseBilled || 0);

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-1">
      <div>
        <Label htmlFor="monthReference">Mês de Referência (AAAA-MM) <span className="text-red-500">*</span></Label>
        <Input
          id="monthReference"
          name="monthReference"
          type="month"
          value={paymentData.monthReference}
          onChange={handleChange}
          className="mt-1 bg-slate-50"
          required
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="numberOfLicensesBilled">Nº de Licenças Cobradas</Label>
          <Input
            id="numberOfLicensesBilled"
            name="numberOfLicensesBilled"
            type="number"
            value={paymentData.numberOfLicensesBilled}
            onChange={handleChange}
            className="mt-1 bg-slate-50"
            min="0"
          />
        </div>
        <div>
          <Label htmlFor="valuePerLicenseBilled">Valor por Licença (R$)</Label>
          <Input
            id="valuePerLicenseBilled"
            name="valuePerLicenseBilled"
            type="number"
            step="0.01"
            value={paymentData.valuePerLicenseBilled}
            onChange={handleChange}
            className="mt-1 bg-slate-50"
            min="0"
          />
        </div>
      </div>
      <div className="p-2 bg-blue-50 border border-blue-200 rounded-md text-sm">
        Valor Total Esperado: <span className="font-semibold">R$ {expectedTotal.toFixed(2)}</span>
      </div>
       <div>
        <Label htmlFor="amountPaid">Valor Pago (R$) <span className="text-red-500">*</span></Label>
        <Input
          id="amountPaid"
          name="amountPaid"
          type="number"
          step="0.01"
          value={paymentData.amountPaid}
          onChange={handleChange}
          className="mt-1 bg-slate-50"
          required
          min="0.01"
        />
      </div>
      <div>
        <Label htmlFor="paymentMethod">Método de Pagamento</Label>
        <Select name="paymentMethod" value={paymentData.paymentMethod} onValueChange={(value) => handleSelectChange('paymentMethod', value)}>
            <SelectTrigger className="mt-1 bg-slate-50"><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
                <SelectItem value="PIX">PIX</SelectItem>
                <SelectItem value="Boleto">Boleto</SelectItem>
                <SelectItem value="Transferência Bancária">Transferência Bancária</SelectItem>
                <SelectItem value="Cartão de Crédito">Cartão de Crédito</SelectItem>
                <SelectItem value="Outro">Outro</SelectItem>
            </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="notes">Observações</Label>
        <Input
          id="notes"
          name="notes"
          value={paymentData.notes}
          onChange={handleChange}
          placeholder="Ex: N° da transação, detalhes adicionais"
          className="mt-1 bg-slate-50"
        />
      </div>
      <div className="flex justify-end gap-3 pt-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSaving} className="bg-purple-600 hover:bg-purple-700">
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Registrar Pagamento
        </Button>
      </div>
    </form>
  );
};

// Componente para o formulário de contato financeiro
const FinancialContactForm = ({ revenda, onSave, isSaving, isEditing, onToggleEdit }) => {
  const [contactData, setContactData] = useState({
    financialContactName: revenda?.financialContactName || '',
    financialContactEmail: revenda?.financialContactEmail || '',
    financialContactWhatsApp: revenda?.financialContactWhatsApp || ''
  });

  useEffect(() => {
    // Atualiza dados quando a revenda muda ou edição é cancelada
    setContactData({
      financialContactName: revenda?.financialContactName || '',
      financialContactEmail: revenda?.financialContactEmail || '',
      financialContactWhatsApp: revenda?.financialContactWhatsApp || ''
    });
  }, [revenda, isEditing]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setContactData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(contactData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isEditing ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="financialContactName">Nome do Responsável</Label>
              <Input
                id="financialContactName"
                name="financialContactName"
                value={contactData.financialContactName}
                onChange={handleChange}
                placeholder="Nome do contato financeiro"
                className="mt-1 bg-slate-50"
              />
            </div>
            <div>
              <Label htmlFor="financialContactEmail">E-mail</Label>
              <Input
                id="financialContactEmail"
                name="financialContactEmail"
                type="email"
                value={contactData.financialContactEmail}
                onChange={handleChange}
                placeholder="email@exemplo.com"
                className="mt-1 bg-slate-50"
              />
            </div>
            <div>
              <Label htmlFor="financialContactWhatsApp">WhatsApp (com DDD)</Label>
              <Input
                id="financialContactWhatsApp"
                name="financialContactWhatsApp"
                value={contactData.financialContactWhatsApp}
                onChange={handleChange}
                placeholder="11999999999"
                className="mt-1 bg-slate-50"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onToggleEdit(false)} 
              disabled={isSaving}
              className="mr-2"
            >
              <X className="h-4 w-4 mr-1" /> Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={isSaving} 
              className="bg-green-600 hover:bg-green-700"
            >
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
              Salvar Alterações
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center text-sm">
              <User className="h-4 w-4 mr-2 text-slate-500" />
              <span className="font-medium text-slate-700">
                {contactData.financialContactName || 'Nenhum contato cadastrado'}
              </span>
            </div>
            {contactData.financialContactEmail && (
              <div className="flex items-center text-sm text-slate-600">
                <Mail className="h-4 w-4 mr-2 text-slate-500" />
                <span>{contactData.financialContactEmail}</span>
              </div>
            )}
            {contactData.financialContactWhatsApp && (
              <div className="flex items-center text-sm text-slate-600">
                <Phone className="h-4 w-4 mr-2 text-slate-500" />
                <span>{contactData.financialContactWhatsApp}</span>
              </div>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onToggleEdit(true)}
            className="mt-3 sm:mt-0"
          >
            <Edit className="h-3.5 w-3.5 mr-1" /> Editar Contato
          </Button>
        </div>
      )}
    </form>
  );
};


export default function ResellerFinancialDetailsModal({ isOpen, onClose, revenda, activeUsersCount, onUpdate }) {
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [showNewPaymentForm, setShowNewPaymentForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && revenda) {
      loadPayments();
      setShowNewPaymentForm(false);
      setIsEditingContact(false);
    }
  }, [isOpen, revenda]);

  const loadPayments = async () => {
    if (!revenda?.id) return;
    setLoading(true);
    try {
      const paymentRecords = await PaymentRecord.filter({ revendaId: revenda.id }, '-paymentDate');
      setPayments(paymentRecords);
    } catch (error) {
      console.error('Erro ao carregar pagamentos:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar o histórico de pagamentos.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNewPaymentSave = async (paymentData) => {
    setIsSaving(true);
    try {
      await PaymentRecord.create({
        ...paymentData,
        revendaId: revenda.id,
        paymentDate: new Date().toISOString(),
      });
      
      // Atualiza o campo lastPaymentMonthReference na entidade Revenda
      if (revenda && revenda.id && paymentData.monthReference) {
        try {
          await Revenda.update(revenda.id, {
              lastPaymentMonthReference: paymentData.monthReference,
          });
        } catch (revendaUpdateError) {
          console.warn("Aviso: Falha ao atualizar o último mês de referência da revenda:", revendaUpdateError);
        }
      }

      await loadPayments();
      if(onUpdate) onUpdate(); // Atualiza a lista de revendas e os dados na página principal
      setShowNewPaymentForm(false);
      toast({
        title: "Sucesso",
        description: "Novo pagamento registrado.",
        variant: "success"
      });
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível registrar o pagamento.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleContactSave = async (contactData) => {
    setIsSaving(true);
    try {
      await Revenda.update(revenda.id, contactData);
      
      setIsEditingContact(false);
      if(onUpdate) onUpdate();
      
      toast({
        title: "Sucesso",
        description: "Dados de contato atualizados com sucesso.",
        variant: "success"
      });
    } catch (error) {
      console.error('Erro ao atualizar contato:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível atualizar os dados de contato.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const totalValue = (revenda?.licenseValuePerUser || 0) * (activeUsersCount || 0);

  const handleClose = () => {
      setShowNewPaymentForm(false);
      setIsEditingContact(false);
      onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-4xl bg-slate-50 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 border-b bg-white sticky top-0 z-10">
          <DialogTitle className="text-xl font-semibold flex items-center gap-2 text-slate-800">
            <DollarSign className="h-6 w-6 text-purple-600" />
            Detalhes Financeiros - {revenda?.name}
          </DialogTitle>
          <DialogDescription className="text-slate-600">
            Gerencie os pagamentos e informações financeiras desta revenda.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {/* Informações da Revenda */}
          <Card className="bg-white shadow-lg rounded-xl border border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg text-slate-700">Informações da Revenda</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                <div>
                  <Label className="text-xs text-slate-500 uppercase tracking-wider">Valor por Licença</Label>
                  <div className="font-semibold text-slate-800 text-base">R$ {(revenda?.licenseValuePerUser || 0).toFixed(2)}</div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase tracking-wider">Usuários Ativos</Label>
                  <div className="font-semibold text-slate-800 text-base">{activeUsersCount}</div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase tracking-wider">Valor Total Estimado</Label>
                  <div className="font-semibold text-slate-800 text-base">R$ {totalValue.toFixed(2)}</div>
                </div>
                {revenda?.lastPaymentMonthReference && (
                 <div className="sm:col-span-1">
                  <Label className="text-xs text-slate-500 uppercase tracking-wider">Último Mês Pago (Ref.)</Label>
                  <div className="font-semibold text-slate-800 text-base">{revenda.lastPaymentMonthReference}</div>
                </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Novo Card: Contato Financeiro */}
          <Card className="bg-white shadow-lg rounded-xl border border-slate-200">
            <CardHeader>
              <CardTitle className="text-lg text-slate-700 flex items-center">
                <Phone className="h-5 w-5 mr-2 text-purple-600" />
                Contato Financeiro
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FinancialContactForm 
                revenda={revenda}
                onSave={handleContactSave}
                isSaving={isSaving}
                isEditing={isEditingContact}
                onToggleEdit={setIsEditingContact}
              />
            </CardContent>
          </Card>

          {/* Notas Administrativas */}
          {revenda?.administrativeNotes && (
            <Card className="bg-white shadow-lg rounded-xl border border-slate-200">
              <CardHeader>
                <CardTitle className="text-lg text-slate-700">Notas Administrativas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">
                  {revenda.administrativeNotes}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Histórico de Pagamentos */}
          <Card className="bg-white shadow-lg rounded-xl border border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between sticky top-0 bg-white/80 backdrop-blur-sm z-[5] py-4 px-6 -mx-6 -mt-6 mb-6 border-b rounded-t-xl">
              <CardTitle className="text-lg text-slate-700">Histórico de Pagamentos</CardTitle>
              {!showNewPaymentForm && (
                <Button 
                    onClick={() => setShowNewPaymentForm(true)} 
                    disabled={isSaving || loading} 
                    className="bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg transition-all"
                    size="sm"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Pagamento
                </Button>
              )}
            </CardHeader>
            <CardContent className="px-0 sm:px-2 md:px-4">
              {showNewPaymentForm ? (
                <NewPaymentForm 
                  revenda={revenda}
                  activeUsersCount={activeUsersCount}
                  onSave={handleNewPaymentSave} 
                  onCancel={() => setShowNewPaymentForm(false)}
                  isSaving={isSaving}
                />
              ) : loading ? (
                <div className="flex justify-center items-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                  <p className="ml-3 text-slate-500">Carregando histórico...</p>
                </div>
              ) : payments.length === 0 ? (
                 <p className="text-center text-slate-500 py-6">Nenhum pagamento registrado para esta revenda.</p>
              ) : (
                <div className="overflow-x-auto">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-slate-600 font-semibold">Data Registro</TableHead>
                      <TableHead className="text-slate-600 font-semibold">Mês Referência</TableHead>
                      <TableHead className="text-slate-600 font-semibold text-right">Valor Pago</TableHead>
                      <TableHead className="text-slate-600 font-semibold">Método</TableHead>
                      <TableHead className="text-slate-600 font-semibold text-center">Licenças</TableHead>
                      <TableHead className="text-slate-600 font-semibold">Observações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id} className="hover:bg-slate-100/50 transition-colors">
                        <TableCell className="text-slate-700 py-3">{format(new Date(payment.paymentDate), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</TableCell>
                        <TableCell className="text-slate-700 py-3">{payment.monthReference}</TableCell>
                        <TableCell className="text-slate-700 font-medium text-right py-3">R$ {payment.amountPaid?.toFixed(2)}</TableCell>
                        <TableCell className="text-slate-700 py-3">
                            <Badge variant={payment.paymentMethod === 'PIX' ? 'default' : 'secondary'} 
                                   className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                              payment.paymentMethod === 'PIX' ? 'bg-green-100 text-green-700 border border-green-200' : 
                                              payment.paymentMethod === 'Boleto' ? 'bg-blue-100 text-blue-700 border border-blue-200' : 
                                              'bg-slate-100 text-slate-700 border border-slate-200'
                                            }`}>
                                {payment.paymentMethod}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-slate-700 text-center py-3">{payment.numberOfLicensesBilled}</TableCell>
                        <TableCell className="text-slate-700 truncate max-w-[100px] sm:max-w-[150px] py-3" title={payment.notes}>{payment.notes || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="p-4 sm:p-6 border-t bg-white sticky bottom-0 z-10">
          <DialogClose asChild>
            <Button 
                variant="outline" 
                onClick={handleClose} 
                className="border-slate-300 hover:bg-slate-100 text-slate-700"
            >
              Fechar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
