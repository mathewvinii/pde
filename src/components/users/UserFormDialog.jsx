import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from '@/components/ui/use-toast';
import { User } from '@/entities/User';
import { TipoUsuario } from '@/entities/TipoUsuario';
import { Revenda } from '@/entities/Revenda';
import { Cargo } from '@/entities/Cargo';
import { UploadFile } from '@/integrations/Core';
import { Loader2, AlertCircle, Users, Upload, X, Camera } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import Avatar from '../ui/Avatar';

const UserFormDialog = ({ isOpen, onClose, user, onSave }) => {
  const [formData, setFormData] = useState({
    full_name: '',
    apelido: '',
    email: '',
    telefone: '',
    tipo_usuario: '',
    cargo: '',
    revendaId: '',
    revendaIds: [],
    status: 'active',
    senha: '',
    avatarUrl: ''
  });

  const [tiposUsuario, setTiposUsuario] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [revendas, setRevendas] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const loadSupportData = async () => {
      if (!isOpen) return;
      setIsLoadingData(true);
      try {
        const [tiposData, cargosData, revendasData] = await Promise.all([
          TipoUsuario.list(),
          Cargo.list(),
          Revenda.list()
        ]);
        
        setTiposUsuario(tiposData.filter(t => t.status === 'ativo'));
        setCargos(cargosData.filter(c => c.status === 'ativo'));
        setRevendas(revendasData.filter(r => r.status === 'ativa'));
      } catch (error) {
        console.error("Erro ao carregar dados de apoio:", error);
        toast({
          title: "Erro",
          description: "Não foi possível carregar os dados necessários.",
          variant: "destructive"
        });
      } finally {
        setIsLoadingData(false);
      }
    };
    loadSupportData();
  }, [isOpen, toast]);

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        apelido: user.apelido || '',
        email: user.email || '',
        telefone: user.telefone || '',
        tipo_usuario: user.tipo_usuario || '',
        cargo: user.cargo || '',
        revendaId: user.revendaId || '',
        revendaIds: user.revendaIds || [],
        status: user.status || 'active',
        senha: '',
        avatarUrl: user.avatarUrl || ''
      });
    } else {
      setFormData({
        full_name: '', apelido: '', email: '', telefone: '', tipo_usuario: '', cargo: '',
        revendaId: '', revendaIds: [], status: 'active', senha: '', avatarUrl: ''
      });
    }
  }, [user, isOpen]);

  const handleChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAvatarUpload = async (file) => {
    if (!file) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Arquivo inválido",
        description: "Por favor, selecione apenas arquivos de imagem.",
        variant: "destructive"
      });
      return;
    }

    // Validar tamanho (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Arquivo muito grande",
        description: "O arquivo deve ter no máximo 5MB.",
        variant: "destructive"
      });
      return;
    }

    setUploadingAvatar(true);
    try {
      const result = await UploadFile({ file });
      const avatarUrl = result.file_url;
      
      setFormData(prev => ({ ...prev, avatarUrl }));
      
      toast({
        title: "Avatar atualizado",
        description: "A foto de perfil foi carregada com sucesso!",
      });
    } catch (error) {
      console.error("Erro ao fazer upload do avatar:", error);
      toast({
        title: "Erro no upload",
        description: "Não foi possível carregar a foto de perfil.",
        variant: "destructive"
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    setFormData(prev => ({ ...prev, avatarUrl: '' }));
    toast({
      title: "Avatar removido",
      description: "A foto de perfil será removida ao salvar.",
    });
  };

  const handleRevendaChange = (revendaId, checked) => {
    setFormData(prev => {
      const newRevendaIds = checked
        ? [...prev.revendaIds, revendaId]
        : prev.revendaIds.filter(id => id !== revendaId);
      const newRevendaIdPrincipal = newRevendaIds.includes(prev.revendaId) ? prev.revendaId : '';
      return { ...prev, revendaIds: newRevendaIds, revendaId: newRevendaIdPrincipal };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (!formData.full_name || !formData.email || !formData.tipo_usuario) {
        toast({ title: "Validação", description: "Preencha todos os campos obrigatórios.", variant: "destructive" });
        setIsSubmitting(false); return;
      }
      if (formData.tipo_usuario !== 'Administrador' && formData.revendaIds.length === 0) {
        toast({ title: "Validação", description: "Usuários não-administradores devem ter pelo menos uma revenda de acesso.", variant: "destructive" });
        setIsSubmitting(false); return;
      }
      if (formData.revendaId && !formData.revendaIds.includes(formData.revendaId)) {
        toast({ title: "Validação", description: "A revenda principal deve estar incluída nas revendas de acesso.", variant: "destructive" });
        setIsSubmitting(false); return;
      }

      // Preparar dados para envio
      const dataToSend = {};
      
      // Campos que podem ser atualizados
      dataToSend.full_name = formData.full_name.trim();
      dataToSend.apelido = formData.apelido ? formData.apelido.trim() : '';
      dataToSend.telefone = formData.telefone || '';
      dataToSend.tipo_usuario = formData.tipo_usuario;
      dataToSend.cargo = formData.cargo || '';
      dataToSend.status = formData.status;
      dataToSend.avatarUrl = formData.avatarUrl || '';
      dataToSend.revendaIds = formData.revendaIds || [];
      
      // Garantir que a revenda principal seja definida se houver revendas de acesso
      if (dataToSend.revendaIds.length > 0) {
        dataToSend.revendaId = formData.revendaId || dataToSend.revendaIds[0];
      } else {
        dataToSend.revendaId = null;
      }

      // Para novo usuário, incluir e-mail
      if (!user) {
        dataToSend.email = formData.email.trim().toLowerCase();
      }
      
      // Incluir senha apenas se preenchida
      if (formData.senha && formData.senha.trim()) {
        dataToSend.senha = formData.senha;
      }

      if (user) {
        await User.update(user.id, dataToSend);
        toast({ title: "Sucesso!", description: "Usuário atualizado com sucesso.", variant: "success" });
      } else {
        await User.create(dataToSend);
        toast({ title: "Sucesso!", description: "Usuário criado com sucesso.", variant: "success" });
      }
      onSave();
      onClose();
    } catch (error) {
      console.error("Erro ao salvar usuário:", error);
      let errorMessage = "Não foi possível salvar o usuário.";
      if (error.message) {
        if (error.message.includes('already exists')) {
          errorMessage = "O e-mail informado já está cadastrado.";
        } else {
          errorMessage = error.message;
        }
      }
      toast({ title: "Erro", description: errorMessage, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const revendasComAcesso = revendas.filter(r => formData.revendaIds.includes(r.id));

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSubmitting && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Users className="w-6 h-6 text-purple-600" />
            {user ? 'Editar Usuário' : 'Novo Usuário'}
          </DialogTitle>
        </DialogHeader>

        {isLoadingData ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
            <span className="ml-2 text-slate-600">Carregando dados...</span>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
                <div className="px-6">
                    <form id="user-form" onSubmit={handleSubmit} className="py-4">
                        <div className="space-y-6">
                            {/* Avatar Section - NOVA */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Camera className="w-5 h-5 text-purple-600" />
                                        Foto do Perfil
                                    </CardTitle>
                                    <CardDescription>
                                        Gerencie a foto de perfil do usuário
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-6">
                                        <Avatar 
                                            user={{ 
                                                full_name: formData.full_name || 'Usuário', 
                                                avatarUrl: formData.avatarUrl 
                                            }} 
                                            size="xl" 
                                        />
                                        
                                        <div className="flex-1">
                                            <p className="text-sm text-slate-600 mb-4">
                                                Adicione ou altere a foto de perfil do usuário. Formatos aceitos: JPG, PNG. Tamanho máximo: 5MB.
                                            </p>
                                            
                                            <div className="flex flex-wrap gap-3">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={uploadingAvatar}
                                                    onClick={() => document.getElementById('avatar-upload').click()}
                                                >
                                                    {uploadingAvatar ? (
                                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                    ) : (
                                                        <Upload className="w-4 h-4 mr-2" />
                                                    )}
                                                    {uploadingAvatar ? 'Enviando...' : 'Escolher Foto'}
                                                </Button>
                                                
                                                {formData.avatarUrl && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={handleRemoveAvatar}
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    >
                                                        <X className="w-4 h-4 mr-2" />
                                                        Remover
                                                    </Button>
                                                )}
                                            </div>
                                            
                                            <input
                                                id="avatar-upload"
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => handleAvatarUpload(e.target.files[0])}
                                                className="hidden"
                                            />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader><CardTitle className="text-lg">Informações Básicas</CardTitle></CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="full_name">Nome Completo *</Label>
                                            <Input id="full_name" value={formData.full_name} onChange={(e) => handleChange('full_name', e.target.value)} placeholder="Digite o nome completo" required />
                                        </div>
                                        <div>
                                            <Label htmlFor="apelido">Apelido <span className="text-slate-400 font-normal text-xs">(nome exibido nos filtros e relatórios)</span></Label>
                                            <Input id="apelido" value={formData.apelido} onChange={(e) => handleChange('apelido', e.target.value)} placeholder="Ex: João Silva" />
                                        </div>
                                        <div>
                                            <Label htmlFor="email">E-mail *</Label>
                                            <Input id="email" type="email" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} placeholder="Digite o e-mail" required disabled={!!user} />
                                            {!!user && <p className="text-xs text-slate-500 mt-1">O e-mail não pode ser alterado após o cadastro.</p>}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="telefone">Telefone</Label>
                                            <Input id="telefone" value={formData.telefone} onChange={(e) => handleChange('telefone', e.target.value)} placeholder="Digite o telefone" />
                                        </div>
                                        <div>
                                            <Label htmlFor="senha">Senha {user ? '(deixe em branco para manter)' : '*'}</Label>
                                            <Input id="senha" type="password" value={formData.senha} onChange={(e) => handleChange('senha', e.target.value)} placeholder={user ? "Nova senha (opcional)" : "Digite a senha"} />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader><CardTitle className="text-lg">Perfil e Cargo</CardTitle></CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="tipo_usuario">Tipo de Usuário *</Label>
                                            <Select value={formData.tipo_usuario} onValueChange={(value) => handleChange('tipo_usuario', value)}>
                                                <SelectTrigger><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                                                <SelectContent>{tiposUsuario.map(tipo => (<SelectItem key={tipo.id} value={tipo.nome}>{tipo.nome}</SelectItem>))}</SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label htmlFor="cargo">Cargo</Label>
                                            <Select value={formData.cargo} onValueChange={(value) => handleChange('cargo', value)}>
                                                <SelectTrigger><SelectValue placeholder="Selecione o cargo" /></SelectTrigger>
                                                <SelectContent>{cargos.map(cargo => (<SelectItem key={cargo.id} value={cargo.nome}>{cargo.nome}</SelectItem>))}</SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div>
                                        <Label htmlFor="status">Status</Label>
                                        <Select value={formData.status} onValueChange={(value) => handleChange('status', value)}>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="active">Ativo</SelectItem>
                                                <SelectItem value="inactive">Inativo</SelectItem>
                                                <SelectItem value="pending_invitation">Aguardando Convite</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </CardContent>
                            </Card>

                            {formData.tipo_usuario !== 'Administrador' && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg">Revendas de Acesso</CardTitle>
                                        <CardDescription>Selecione as revendas que este usuário pode acessar. Usuários não-administradores devem ter pelo menos uma revenda.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-4">
                                            {revendas.length === 0 ? (
                                                <div className="text-center py-8 text-slate-500">
                                                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                                                    <p>Nenhuma revenda cadastrada</p>
                                                </div>
                                            ) : (
                                                <div className="max-h-60 overflow-y-auto border rounded-lg p-2">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                        {revendas.map(revenda => (
                                                            <div key={revenda.id} className="flex items-center space-x-2 p-2 rounded hover:bg-slate-50 border border-transparent hover:border-purple-200 transition-colors">
                                                                <Checkbox id={`revenda-${revenda.id}`} checked={formData.revendaIds.includes(revenda.id)} onCheckedChange={(checked) => handleRevendaChange(revenda.id, checked)} />
                                                                <Label htmlFor={`revenda-${revenda.id}`} className="text-sm cursor-pointer flex-1">
                                                                    <div className="font-medium">{revenda.name}</div>
                                                                    <div className="text-xs text-slate-500">{revenda.code} - {revenda.state}</div>
                                                                </Label>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {revendasComAcesso.length > 0 && (
                                                <div className="mt-4 pt-4 border-t">
                                                    <Label htmlFor="revendaId">Revenda Principal</Label>
                                                    <Select value={formData.revendaId} onValueChange={(value) => handleChange('revendaId', value)}>
                                                        <SelectTrigger><SelectValue placeholder="Selecione a revenda principal" /></SelectTrigger>
                                                        <SelectContent>{revendasComAcesso.map(revenda => (<SelectItem key={revenda.id} value={revenda.id}>{revenda.name} ({revenda.code})</SelectItem>))}</SelectContent>
                                                    </Select>
                                                    <p className="text-xs text-slate-500 mt-1">A revenda principal será usada como padrão em formulários e relatórios.</p>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </form>
                </div>
            </div>

            <DialogFooter className="p-6 pt-4 border-t flex-shrink-0 bg-slate-50">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
              <Button type="submit" form="user-form" disabled={isSubmitting} className="bg-purple-600 hover:bg-purple-700">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {user ? 'Atualizar' : 'Criar'} Usuário
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default UserFormDialog;