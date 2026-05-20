import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, UserCheck } from 'lucide-react';
import { User } from '@/entities/User';
import { CustomForm } from '@/entities/CustomForm';
import { RotaAssessment } from '@/entities/RotaAssessment';
import { useToast } from "@/components/ui/use-toast";
import { format, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';


const CadastrarRotasModal = ({ isOpen, onClose, onSuccess, rotaToEdit }) => {
  const [loading, setLoading] = useState(false);
  const [usuarios, setUsuarios] = useState([]);
  const [vendedores, setVendedores] = useState([]);
  const [formularios, setFormularios] = useState([]);
  const { toast } = useToast();

  const getInitialFormData = () => ({
    avaliadorId: '',
    formularioId: '',
    quantidadeRotasMensais: '',
    mesReferencia: '',
    vendedoresObrigatorios: []
  });

  const [formData, setFormData] = useState(getInitialFormData());

  const [novoVendedor, setNovoVendedor] = useState({
    vendedorId: '',
    quantidadeMinima: ''
  });

  const [monthOptions, setMonthOptions] = useState([]);

  useEffect(() => {
    // Gerar opções de meses
    const options = [{ value: 'all-months', label: 'Repetir Mensalmente (Todos os Meses)' }];
    const today = new Date();
    for (let i = 0; i < 12; i++) {
      const date = addMonths(today, i);
      options.push({
        value: format(date, 'yyyy-MM'),
        label: format(date, 'MMMM yyyy', { locale: ptBR }).replace(/^\w/, (c) => c.toUpperCase())
      });
    }
    setMonthOptions(options);

    if (isOpen) {
      loadData();
      if (rotaToEdit) {
        // Modo Edição: Preencher formulário com dados existentes
        setFormData({
          avaliadorId: rotaToEdit.avaliadorId || '',
          formularioId: rotaToEdit.formularioId || '',
          quantidadeRotasMensais: rotaToEdit.quantidadeRotasMensais || '',
          mesReferencia: rotaToEdit.mesReferencia || '',
          vendedoresObrigatorios: rotaToEdit.vendedoresObrigatorios || []
        });
      } else {
        // Modo Criação: Resetar formulário e definir mês atual
        const initialMonth = format(today, 'yyyy-MM');
        setFormData(prev => ({ ...getInitialFormData(), mesReferencia: initialMonth }));
      }
    }
  }, [isOpen, rotaToEdit]);

  const loadData = async () => {
    try {
      const [usuariosData, formularioData] = await Promise.all([
        User.filter({ status: 'active' }),
        CustomForm.filter({ status: 'ativo' })
      ]);
      
      setUsuarios(usuariosData);
      setVendedores(usuariosData.filter(u => u.tipo_usuario === 'Vendedor' || u.tipo_usuario === 'Promotor'));
      setFormularios(formularioData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      toast({ title: "Erro ao carregar dados", variant: "destructive" });
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const adicionarVendedor = () => {
    if (!novoVendedor.vendedorId || !novoVendedor.quantidadeMinima) {
      toast({ title: "Preencha todos os campos do vendedor", variant: "destructive" });
      return;
    }

    const vendedorSelecionado = vendedores.find(v => v.id === novoVendedor.vendedorId);
    if (!vendedorSelecionado) return;

    if (formData.vendedoresObrigatorios.some(v => v.vendedorId === novoVendedor.vendedorId)) {
      toast({ title: "Vendedor já adicionado", variant: "destructive" });
      return;
    }

    const vendedorCompleto = {
      vendedorId: novoVendedor.vendedorId,
      vendedorNome: vendedorSelecionado?.apelido || vendedorSelecionado?.full_name,
      quantidadeMinima: parseInt(novoVendedor.quantidadeMinima)
    };

    setFormData(prev => ({
      ...prev,
      vendedoresObrigatorios: [...prev.vendedoresObrigatorios, vendedorCompleto]
    }));

    setNovoVendedor({ vendedorId: '', quantidadeMinima: '' });
  };

  const removerVendedor = (vendedorId) => {
    setFormData(prev => ({
      ...prev,
      vendedoresObrigatorios: prev.vendedoresObrigatorios.filter(v => v.vendedorId !== vendedorId)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.avaliadorId || !formData.formularioId || !formData.quantidadeRotasMensais || !formData.mesReferencia) {
      toast({ title: "Preencha todos os campos obrigatórios", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const avaliadorSelecionado = usuarios.find(u => u.id === formData.avaliadorId);
      const formularioSelecionado = formularios.find(f => f.id === formData.formularioId);

      const dataToSave = {
         avaliadorId: formData.avaliadorId,
         avaliadorNome: avaliadorSelecionado?.apelido || avaliadorSelecionado?.full_name,
         evaluatorNickname: avaliadorSelecionado?.apelido || avaliadorSelecionado?.nickname,
         formularioId: formData.formularioId,
         formularioTitulo: formularioSelecionado.title,
         quantidadeRotasMensais: parseInt(formData.quantidadeRotasMensais),
         mesReferencia: formData.mesReferencia,
         vendedoresObrigatorios: formData.vendedoresObrigatorios,
         status: 'ativo'
       };

      if (rotaToEdit) {
        // Modo Edição
        await RotaAssessment.update(rotaToEdit.id, dataToSave);
        toast({ title: "Rota Assessment atualizada com sucesso!", variant: "success" });
      } else {
        // Modo Criação
        await RotaAssessment.create({ ...dataToSave, dataCriacao: new Date().toISOString() });
        toast({ title: "Rota Assessment cadastrada com sucesso!", variant: "success" });
      }
      
      onSuccess && onSuccess();
      handleClose();
    } catch (error) {
      console.error("Erro ao salvar rota assessment:", error);
      toast({ title: "Erro ao salvar rota assessment", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-slate-800">
            {rotaToEdit ? 'Editar Rota Assessment' : 'Cadastrar Rota Assessment'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="avaliador">Avaliador *</Label>
              <Select value={formData.avaliadorId} onValueChange={(value) => handleInputChange('avaliadorId', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o avaliador..." />
                </SelectTrigger>
                <SelectContent>
                   {usuarios.map(usuario => (
                     <SelectItem key={usuario.id} value={usuario.id}>
                       {usuario.apelido || usuario.full_name} ({usuario.tipo_usuario})
                     </SelectItem>
                   ))}
                 </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="formulario">Formulário *</Label>
              <Select value={formData.formularioId} onValueChange={(value) => handleInputChange('formularioId', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o formulário..." />
                </SelectTrigger>
                <SelectContent>
                  {formularios.map(form => (
                    <SelectItem key={form.id} value={form.id}>
                      {form.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="quantidade">Quantidade de Rotas Mensais *</Label>
              <Input
                id="quantidade"
                type="number"
                min="1"
                placeholder="Ex: 10"
                value={formData.quantidadeRotasMensais}
                onChange={(e) => handleInputChange('quantidadeRotasMensais', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="mes">Mês de Referência *</Label>
              <Select value={formData.mesReferencia} onValueChange={(value) => handleInputChange('mesReferencia', value)}>
                <SelectTrigger id="mes">
                  <SelectValue placeholder="Selecione o período..." />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <UserCheck className="w-5 h-5" />
                Vendedores Obrigatórios (Opcional)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <Label>Vendedor</Label>
                  <Select value={novoVendedor.vendedorId} onValueChange={(value) => setNovoVendedor(prev => ({ ...prev, vendedorId: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                       {vendedores.map(vendedor => (
                         <SelectItem key={vendedor.id} value={vendedor.id}>
                           {vendedor.apelido || vendedor.full_name}
                         </SelectItem>
                       ))}
                     </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Quantidade Mínima</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Ex: 3"
                    value={novoVendedor.quantidadeMinima}
                    onChange={(e) => setNovoVendedor(prev => ({ ...prev, quantidadeMinima: e.target.value }))}
                  />
                </div>
                <Button type="button" onClick={adicionarVendedor} variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar
                </Button>
              </div>

              {formData.vendedoresObrigatorios.length > 0 && (
                <div className="space-y-2">
                  <Label>Vendedores Adicionados:</Label>
                  {formData.vendedoresObrigatorios.map((vendedor, index) => (
                    <div key={index} className="flex items-center justify-between bg-slate-50 p-3 rounded-md">
                      <div>
                        <Badge variant="outline" className="mr-2">{vendedor.vendedorNome}</Badge>
                        <span className="text-sm text-slate-600">Min: {vendedor.quantidadeMinima} rotas</span>
                      </div>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => removerVendedor(vendedor.vendedorId)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" onClick={handleSubmit} disabled={loading}>
            {loading ? "Salvando..." : (rotaToEdit ? "Salvar Alterações" : "Cadastrar")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CadastrarRotasModal;