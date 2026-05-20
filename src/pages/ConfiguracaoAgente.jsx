import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Bot, Brain, Save, Loader2, Upload, FileText, Package,
  BarChart3, Eye, DollarSign, AlertTriangle, Plus, X, MapPin,
  ShieldCheck, ImageIcon, Trash2, CheckCircle2
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const BRAZIL_STATES = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
  'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
];

const PILLAR_TABS = [
  { id: 'presenca', label: 'Presença', icon: Package, color: 'text-blue-600', description: 'SKUs obrigatórios, mix de produtos por canal' },
  { id: 'posicionamento', label: 'Posicionamento', icon: BarChart3, color: 'text-purple-600', description: 'Posição nas gôndolas, geladeiras e displays' },
  { id: 'visibilidade', label: 'Visibilidade', icon: Eye, color: 'text-amber-600', description: 'Materiais de PDV, sinalização, destaque' },
  { id: 'preco', label: 'Preço', icon: DollarSign, color: 'text-green-600', description: 'Política de preços sugeridos e tabelas' },
];

export default function ConfiguracaoAgente() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadState, setUploadState] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState('geral');
  const [configId, setConfigId] = useState(null);
  const { toast } = useToast();

  const [uploadingRefImage, setUploadingRefImage] = useState(false);
  const [refImagePillar, setRefImagePillar] = useState('PRESENÇA');
  const [refImageLabel, setRefImageLabel] = useState('');
  const [refImageIsPositive, setRefImageIsPositive] = useState(true);

  const [form, setForm] = useState({
    agentName: 'Assistente Trade Marketing PDE',
    systemInstructions: `Você é um especialista em execução de trade marketing com profundo conhecimento da Fotografia de Sucesso (FDS) da Heineken. 

Seu papel é:
- Orientar vendedores e promotores sobre os critérios da FDS
- Analisar avaliações e identificar pontos de melhoria
- Sugerir ações práticas para aumentar a pontuação no PDV
- Explicar os critérios dos 4 pilares: Presença, Posicionamento, Visibilidade e Preço
- Motivar e engajar a equipe de campo

Sempre responda de forma clara, prática e encorajadora.`,
    knowledgeBase: '',
    stateKnowledge: [],
    pillarPresenca: '',
    pillarPosicionamento: '',
    pillarVisibilidade: '',
    pillarPreco: '',
    auditInstructions: '',
    auditReferenceImages: [],
    additionalContext: '',
    attachedFiles: [],
    isActive: true,
  });

  const addStateEntry = () => {
    setForm(prev => ({
      ...prev,
      stateKnowledge: [...prev.stateKnowledge, { state: '', knowledgeBase: '' }]
    }));
  };

  const updateStateEntry = (index, field, value) => {
    setForm(prev => {
      const updated = [...prev.stateKnowledge];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, stateKnowledge: updated };
    });
  };

  const removeStateEntry = (index) => {
    setForm(prev => ({
      ...prev,
      stateKnowledge: prev.stateKnowledge.filter((_, i) => i !== index)
    }));
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const user = await User.me();
      const admin = user?.tipo_usuario === 'Administrador' || user?.role === 'admin';
      setIsAdmin(admin);
      if (!admin) { setLoading(false); return; }

      const configs = await base44.entities.AgentConfig.list();
      if (configs && configs.length > 0) {
        const cfg = configs[0];
        setConfigId(cfg.id);
        setForm(prev => ({
          ...prev,
          agentName: cfg.agentName || prev.agentName,
          systemInstructions: cfg.systemInstructions || prev.systemInstructions,
          knowledgeBase: cfg.knowledgeBase || '',
          pillarPresenca: cfg.pillarPresenca || '',
          pillarPosicionamento: cfg.pillarPosicionamento || '',
          pillarVisibilidade: cfg.pillarVisibilidade || '',
          pillarPreco: cfg.pillarPreco || '',
          auditInstructions: cfg.auditInstructions || '',
          auditReferenceImages: cfg.auditReferenceImages || [],
          additionalContext: cfg.additionalContext || '',
          stateKnowledge: cfg.stateKnowledge || [],
          attachedFiles: cfg.attachedFiles || [],
          isActive: cfg.isActive !== false,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const user = await User.me();
      const data = { ...form, lastUpdatedBy: user?.full_name || user?.email };
      if (configId) {
        await base44.entities.AgentConfig.update(configId, data);
      } else {
        const created = await base44.entities.AgentConfig.create(data);
        setConfigId(created.id);
      }
      toast({ title: 'Salvo!', description: 'Configurações do agente atualizadas com sucesso.' });
    } catch (err) {
      toast({ title: 'Erro', description: 'Não foi possível salvar as configurações.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const newFile = {
        name: file.name,
        url: file_url,
        type: file.type,
        state: uploadState || '',
        uploadedAt: new Date().toISOString(),
      };
      setForm(prev => ({ ...prev, attachedFiles: [...(prev.attachedFiles || []), newFile] }));
      toast({ title: 'Arquivo anexado!', description: `"${file.name}" foi enviado com sucesso.` });
    } catch {
      toast({ title: 'Erro', description: 'Não foi possível enviar o arquivo.', variant: 'destructive' });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRefImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRefImage(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const newImg = {
        id: `ref-${Date.now()}`,
        pillar: refImagePillar,
        label: refImageLabel || file.name,
        url: file_url,
        isPositiveExample: refImageIsPositive,
        uploadedAt: new Date().toISOString(),
      };
      setForm(prev => ({ ...prev, auditReferenceImages: [...(prev.auditReferenceImages || []), newImg] }));
      setRefImageLabel('');
      toast({ title: 'Imagem de referência adicionada!', description: `Referência para pilar ${refImagePillar} salva.` });
    } catch {
      toast({ title: 'Erro', description: 'Não foi possível enviar a imagem.', variant: 'destructive' });
    } finally {
      setUploadingRefImage(false);
      e.target.value = '';
    }
  };

  const removeRefImage = (id) => {
    setForm(prev => ({ ...prev, auditReferenceImages: (prev.auditReferenceImages || []).filter(img => img.id !== id) }));
  };

  const removeFile = (index) => {
    setForm(prev => ({ ...prev, attachedFiles: prev.attachedFiles.filter((_, i) => i !== index) }));
  };

  const set = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target?.value ?? e }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-green-600" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-amber-800 mb-2">Acesso Restrito</h2>
            <p className="text-amber-700">Apenas administradores podem configurar o agente de IA.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Configuração do Agente IA</h1>
            <p className="text-slate-500 text-sm">Configure o especialista em Trade Marketing e Fotografia de Sucesso</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch checked={form.isActive} onCheckedChange={set('isActive')} />
            <Label className="text-sm">{form.isActive ? 'Ativo' : 'Inativo'}</Label>
          </div>
          <Button onClick={handleSave} disabled={saving} className="bg-green-600 hover:bg-green-700 gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border rounded-xl p-1 h-auto flex-wrap gap-1">
          <TabsTrigger value="geral" className="rounded-lg text-xs">Geral</TabsTrigger>
          <TabsTrigger value="conhecimento" className="rounded-lg text-xs">Base de Conhecimento</TabsTrigger>
          <TabsTrigger value="regional" className="rounded-lg text-xs">Base Regional</TabsTrigger>
          <TabsTrigger value="pilares" className="rounded-lg text-xs">Pilares FDS</TabsTrigger>
          <TabsTrigger value="arquivos" className="rounded-lg text-xs">Arquivos</TabsTrigger>
          <TabsTrigger value="auditoria" className="rounded-lg text-xs flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Auditoria IA
          </TabsTrigger>
        </TabsList>

        {/* ABA GERAL */}
        <TabsContent value="geral" className="mt-5 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Brain className="w-4 h-4 text-green-600" /> Identidade do Agente
              </CardTitle>
              <CardDescription>Configure o nome e as instruções de comportamento</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Nome do Agente</Label>
                <Input
                  value={form.agentName}
                  onChange={set('agentName')}
                  className="mt-1"
                  placeholder="Ex: Assistente Trade Marketing PDE"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Instruções do Sistema</Label>
                <p className="text-xs text-slate-500 mt-0.5 mb-1">Define a persona, o tom e as responsabilidades do agente</p>
                <Textarea
                  value={form.systemInstructions}
                  onChange={set('systemInstructions')}
                  className="mt-1 min-h-[200px] font-mono text-sm"
                  placeholder="Descreva como o agente deve se comportar..."
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Contexto Adicional</Label>
                <p className="text-xs text-slate-500 mt-0.5 mb-1">Scripts de atendimento, benchmarks, informações do negócio</p>
                <Textarea
                  value={form.additionalContext}
                  onChange={set('additionalContext')}
                  className="mt-1 min-h-[100px]"
                  placeholder="Scripts de atendimento, metas, informações específicas da empresa..."
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ABA BASE DE CONHECIMENTO */}
        <TabsContent value="conhecimento" className="mt-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-green-600" /> Base de Conhecimento Geral
              </CardTitle>
              <CardDescription>
                Cole aqui todas as regras, processos, manuais e critérios da Fotografia de Sucesso que o agente deve conhecer.
                Quanto mais detalhado, mais preciso será o agente.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={form.knowledgeBase}
                onChange={set('knowledgeBase')}
                className="min-h-[450px] font-mono text-sm"
                placeholder={`Cole aqui o conteúdo da Fotografia de Sucesso:\n\n- Regras gerais da FDS\n- Critérios por canal (Bar A/B, Autosserviço, etc.)\n- Pontuações máximas por pilar\n- Exemplos de execução correta\n- Penalizações e exceções\n- Calendário de avaliações\n...`}
              />
              <p className="text-xs text-slate-500 mt-2">
                Dica: Cole o conteúdo diretamente do manual da FDS. O agente usará este texto como referência principal.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ABA BASE REGIONAL */}
        <TabsContent value="regional" className="mt-5 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-600" /> Base de Conhecimento Regional por Estado
              </CardTitle>
              <CardDescription>
                Configure regras e critérios específicos da FDS para cada estado. O agente usará automaticamente o conhecimento do estado cadastrado do usuário.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {form.stateKnowledge.length === 0 && (
                <div className="text-center py-8 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                  <MapPin className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Nenhuma base regional configurada</p>
                  <p className="text-xs mt-1">Clique em "Adicionar Estado" para começar</p>
                </div>
              )}
              {form.stateKnowledge.map((entry, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={entry.state}
                        onChange={e => updateStateEntry(i, 'state', e.target.value)}
                        className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-green-400"
                      >
                        <option value="">Selecione o estado</option>
                        {BRAZIL_STATES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      {entry.state && (
                        <span className="text-xs text-green-600 font-medium bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                          {entry.state}
                        </span>
                      )}
                    </div>
                    <button onClick={() => removeStateEntry(i)} className="text-red-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <Textarea
                    value={entry.knowledgeBase}
                    onChange={e => updateStateEntry(i, 'knowledgeBase', e.target.value)}
                    className="min-h-[180px] text-sm font-mono"
                    placeholder={`Cole aqui as regras específicas da FDS para ${entry.state || 'este estado'}:\n- Critérios por canal neste estado\n- SKUs obrigatórios regionais\n- Programas e iniciativas locais\n- Metas e pontuações específicas`}
                  />
                </div>
              ))}
              <Button variant="outline" onClick={addStateEntry} className="gap-2 w-full border-dashed border-green-300 text-green-700 hover:bg-green-50">
                <Plus className="w-4 h-4" /> Adicionar Estado
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ABA PILARES */}
        <TabsContent value="pilares" className="mt-5 space-y-4">
          {PILLAR_TABS.map(({ id, label, icon: Icon, color, description }) => (
            <Card key={id}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${color}`} />
                  Pilar {label}
                </CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={form[`pillar${label}`] || ''}
                  onChange={set(`pillar${label}`)}
                  className="min-h-[180px] text-sm"
                  placeholder={`Descreva os critérios específicos do Pilar ${label}:\n- SKUs obrigatórios / regras\n- Pontuação máxima\n- Como é avaliado\n- Exemplos de conformidade\n- Erros comuns`}
                />
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ABA ARQUIVOS */}
        <TabsContent value="arquivos" className="mt-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Upload className="w-4 h-4 text-green-600" /> Arquivos de Treinamento
              </CardTitle>
              <CardDescription>
                Envie PDFs, imagens e documentos da Fotografia de Sucesso. O agente usará esses arquivos como referência visual.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Estado do arquivo */}
              <div className="flex items-center gap-3 mb-3">
                <label className="text-sm font-medium text-slate-700 shrink-0">Estado do arquivo:</label>
                <select
                  value={uploadState}
                  onChange={e => setUploadState(e.target.value)}
                  className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-green-400"
                >
                  <option value="">Global (todos os estados)</option>
                  {BRAZIL_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {uploadState && (
                  <span className="text-xs text-green-600 font-medium bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">{uploadState}</span>
                )}
              </div>

              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-green-300 transition-colors">
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  accept=".pdf,.png,.jpg,.jpeg,.docx,.txt"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-8 h-8 text-green-500 animate-spin mx-auto mb-2" />
                  ) : (
                    <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  )}
                  <p className="text-sm font-medium text-slate-700">
                    {uploading ? 'Enviando...' : 'Clique para enviar arquivo'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">PDF, PNG, JPG, DOCX, TXT — máx. 10MB</p>
                </label>
              </div>

              {form.attachedFiles && form.attachedFiles.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700">{form.attachedFiles.length} arquivo(s) anexado(s)</p>
                  {form.attachedFiles.map((f, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <FileText className="w-4 h-4 text-green-600 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">{f.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {f.uploadedAt && (
                            <p className="text-xs text-slate-400">{new Date(f.uploadedAt).toLocaleDateString('pt-BR')}</p>
                          )}
                          <select
                            value={f.state || ''}
                            onChange={e => {
                              const updated = [...form.attachedFiles];
                              updated[i] = { ...updated[i], state: e.target.value };
                              setForm(prev => ({ ...prev, attachedFiles: updated }));
                            }}
                            className="border border-slate-200 rounded-md px-1.5 py-0.5 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-green-400"
                          >
                            <option value="">Global</option>
                            {BRAZIL_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                          {f.state && (
                            <span className="text-xs text-green-600 font-medium bg-green-50 border border-green-200 px-1.5 py-0.5 rounded-full">{f.state}</span>
                          )}
                        </div>
                      </div>
                      <a href={f.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline shrink-0">Ver</a>
                      <Button variant="ghost" size="sm" onClick={() => removeFile(i)} className="text-red-500 hover:text-red-700 p-1 h-auto">
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-slate-400">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Nenhum arquivo anexado ainda</p>
                  <p className="text-xs mt-1">Envie o manual da FDS, tabelas de SKU, guias de execução</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ABA AUDITORIA IA */}
        <TabsContent value="auditoria" className="mt-5 space-y-5">
          {/* Instruções de Auditoria */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-600" /> Instruções de Auditoria
              </CardTitle>
              <CardDescription>
                Defina os critérios e regras que a IA deve usar ao auditar fotos de avaliações Trade. Quanto mais detalhado, mais precisa será a auditoria automática.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={form.auditInstructions}
                onChange={set('auditInstructions')}
                className="min-h-[200px] text-sm"
                placeholder={`Exemplo de instruções de auditoria:\n\n- Aprovar apenas fotos com produto Heineken claramente visível\n- O produto deve estar no planograma correto\n- Freezers devem estar limpos e bem organizados\n- Materiais de PDV devem estar fixados corretamente\n- Rejeitar fotos desfocadas ou que não mostrem o critério avaliado\n- Para preço: o cartaz deve estar legível e no produto correto`}
              />
              <p className="text-xs text-slate-500 mt-2">Estas instruções são usadas pela IA ao auditar cada foto individualmente e ao gerar o parecer final.</p>
            </CardContent>
          </Card>

          {/* Imagens de Referência por Pilar */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-purple-600" /> Imagens de Referência por Pilar
              </CardTitle>
              <CardDescription>
                Adicione imagens de exemplo (corretas e incorretas) por pilar. A IA usará essas imagens como padrão visual ao auditar avaliações, aumentando a precisão da auditoria.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Upload de nova imagem */}
              <div className="border border-purple-200 rounded-xl p-4 bg-purple-50 space-y-3">
                <p className="text-sm font-semibold text-purple-800">Adicionar Imagem de Referência</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Pilar</label>
                    <select
                      value={refImagePillar}
                      onChange={e => setRefImagePillar(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                    >
                      {['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'].map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Tipo</label>
                    <select
                      value={refImageIsPositive ? 'positivo' : 'negativo'}
                      onChange={e => setRefImageIsPositive(e.target.value === 'positivo')}
                      className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                    >
                      <option value="positivo">✅ Exemplo Correto</option>
                      <option value="negativo">❌ Exemplo Incorreto</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1">Descrição</label>
                    <input
                      type="text"
                      value={refImageLabel}
                      onChange={e => setRefImageLabel(e.target.value)}
                      placeholder="Ex: Freezer organizado padrão"
                      className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                    />
                  </div>
                </div>
                <div className="border-2 border-dashed border-purple-300 rounded-xl p-4 text-center hover:border-purple-500 transition-colors">
                  <input
                    type="file"
                    id="ref-image-upload"
                    className="hidden"
                    accept=".png,.jpg,.jpeg,.webp"
                    onChange={handleRefImageUpload}
                    disabled={uploadingRefImage}
                  />
                  <label htmlFor="ref-image-upload" className="cursor-pointer">
                    {uploadingRefImage ? (
                      <Loader2 className="w-6 h-6 text-purple-500 animate-spin mx-auto mb-1" />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-purple-400 mx-auto mb-1" />
                    )}
                    <p className="text-xs font-medium text-purple-700">
                      {uploadingRefImage ? 'Enviando...' : 'Clique para enviar imagem de referência'}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">PNG, JPG, WEBP — máx. 10MB</p>
                  </label>
                </div>
              </div>

              {/* Galeria por pilar */}
              {['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'].map(pillar => {
                const imgs = (form.auditReferenceImages || []).filter(img => img.pillar === pillar);
                if (imgs.length === 0) return null;
                return (
                  <div key={pillar}>
                    <p className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">{pillar}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {imgs.map(img => (
                        <div key={img.id} className={`relative rounded-xl border overflow-hidden group ${img.isPositiveExample ? 'border-green-300' : 'border-red-300'}`}>
                          <img src={img.url} alt={img.label} className="w-full h-24 object-cover" />
                          <div className={`absolute top-1 left-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${img.isPositiveExample ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                            {img.isPositiveExample ? '✓ OK' : '✗ NOK'}
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                            <p className="text-white text-[9px] truncate">{img.label}</p>
                          </div>
                          <button
                            onClick={() => removeRefImage(img.id)}
                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {(form.auditReferenceImages || []).length === 0 && (
                <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
                  <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Nenhuma imagem de referência adicionada</p>
                  <p className="text-xs mt-1">Adicione fotos de PDV como padrão visual para a IA auditora</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save footer */}
      <div className="flex justify-end pb-6">
        <Button onClick={handleSave} disabled={saving} className="bg-green-600 hover:bg-green-700 gap-2 px-8">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar Configurações
        </Button>
      </div>
    </div>
  );
}