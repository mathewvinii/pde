import React, { useState, useEffect, useRef } from 'react';
import { compressImageWithPreview } from '@/utils/imageCompression';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/components/ui/use-toast';
import { Client } from '@/entities/Client';
import { Concorrente } from '@/entities/Concorrente';
import { ProdutoConcorrente } from '@/entities/ProdutoConcorrente';
import { PrecoConcorrente } from '@/entities/PrecoConcorrente';
import { VisibilidadeConcorrente } from '@/entities/VisibilidadeConcorrente';
import { User } from '@/entities/User';
import { UploadFile } from '@/integrations/Core';
import { Package, DollarSign, Loader2, Save, ChevronLeft, ChevronDown, ChevronUp, Store, MapPin, Hash, TrendingDown, Plus, Trash2, Camera, ImageIcon } from 'lucide-react';
import ClientSearchConcorrente from '@/components/inteligencia/ClientSearchConcorrente';


const EMPTY_PRECO_ITEM = { concorrenteId: '', produtoId: '', preco: '', observacoes: '', foto: null, fotoPreview: null };
const EMPTY_VIS_ITEM = { concorrenteId: '', produtoId: '', tipo: '', descricao: '', foto: null, fotoPreview: null };

// Componente de upload de foto com opção câmera/galeria
const FotoUploader = ({ value, preview, onChange, label, required }) => {
  const cameraRef = useRef();
  const galeriaRef = useRef();

  const handleFile = async (file) => {
    if (!file) return;
    // Comprimir antes de gerar preview para não manter imagem bruta na RAM
    const { compressedFile, previewUrl } = await compressImageWithPreview(file);
    onChange(compressedFile, previewUrl);
  };

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-900">
        {label} {required ? <span className="text-red-500">*</span> : <span className="text-slate-400 font-normal">(Opcional)</span>}
      </Label>
      {preview ? (
        <div className="relative">
          <img src={preview} alt="preview" className="w-full h-36 object-cover rounded-xl border border-slate-200" />
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 shadow flex items-center justify-center"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-500" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-orange-50 hover:border-orange-300 text-xs font-medium text-slate-600 hover:text-orange-600 transition-all"
          >
            <Camera className="w-4 h-4" /> Câmera
          </button>
          <button
            type="button"
            onClick={() => galeriaRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 transition-all"
          >
            <ImageIcon className="w-4 h-4" /> Galeria
          </button>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
          <input ref={galeriaRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
        </div>
      )}
    </div>
  );
};

const RegistroAcoesConcorrente = () => {
  const [selectedClient, setSelectedClient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [concorrentes, setConcorrentes] = useState([]);
  const [produtosConcorrentes, setProdutosConcorrentes] = useState([]);
  const [clients, setClients] = useState([]);
  const { toast } = useToast();

  // Lista de itens de preço
  const [precoItems, setPrecoItems] = useState([{ ...EMPTY_PRECO_ITEM }]);
  const [precoExpanded, setPrecoExpanded] = useState([true]);
  const [isSubmittingPreco, setIsSubmittingPreco] = useState(false);

  // Lista de itens de visibilidade
  const [visItems, setVisItems] = useState([{ ...EMPTY_VIS_ITEM }]);
  const [visExpanded, setVisExpanded] = useState([true]);
  const [isSubmittingVisibilidade, setIsSubmittingVisibilidade] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [user, concorrentesData, produtosData] = await Promise.all([
          User.me(),
          Concorrente.filter({ status: 'ativo' }),
          ProdutoConcorrente.filter({ status: 'ativo' })
        ]);
        setCurrentUser(user);
        setConcorrentes(concorrentesData);
        setProdutosConcorrentes(produtosData);

        let clientsData = [];
        if (user.tipo_usuario === 'Administrador') {
          clientsData = await Client.list('-created_date', 300);
        } else if (user.revendaIds && user.revendaIds.length > 0) {
          const arrays = await Promise.all(user.revendaIds.map(rid => Client.filter({ revendaId: rid })));
          clientsData = arrays.flat();
        } else {
          clientsData = await Client.list('-created_date', 300);
        }
        setClients(clientsData.sort((a, b) => (a.fantasyName || '').localeCompare(b.fantasyName || '')));
      } catch (error) {
        toast({ title: "Erro ao carregar dados iniciais", description: error.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getGpsLocation = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Geolocalização não suportada.")); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => reject(new Error(`Erro GPS: ${err.message}`))
    );
  });

  const handleFileUpload = async (file) => {
    if (!file) return null;
    // Arquivo já vem comprimido pelo FotoUploader
    const result = await UploadFile({ file });
    return result.file_url;
  };

  // --- PREÇO ---
  const updatePrecoItem = (idx, field, value) => {
    setPrecoItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };
  const addPrecoItem = () => { setPrecoItems(prev => [...prev, { ...EMPTY_PRECO_ITEM }]); setPrecoExpanded(prev => [...prev, true]); };
  const removePrecoItem = (idx) => { setPrecoItems(prev => prev.filter((_, i) => i !== idx)); setPrecoExpanded(prev => prev.filter((_, i) => i !== idx)); };
  const togglePreco = (idx) => setPrecoExpanded(prev => prev.map((v, i) => i === idx ? !v : v));

  const handleSubmitPreco = async (e) => {
    e.preventDefault();
    setIsSubmittingPreco(true);
    try {
      const location = await getGpsLocation();
      for (const item of precoItems) {
        if (!item.produtoId || !item.preco) throw new Error("Preencha produto e preço em todos os itens.");
        const foto_url = await handleFileUpload(item.foto);
        const produto = produtosConcorrentes.find(p => p.id === item.produtoId);
        const concorrente = concorrentes.find(c => c.id === produto.concorrenteId);
        await PrecoConcorrente.create({
          produtoConcorrenteId: produto.id,
          produtoConcorrenteNome: produto.nome,
          concorrenteNome: concorrente.nome,
          clienteId: selectedClient.id,
          clienteNome: selectedClient.fantasyName,
          dataObservacao: new Date().toISOString(),
          precoObservado: parseFloat(item.preco),
          observacoes: item.observacoes,
          observadorId: currentUser.id,
          observadorNome: currentUser?.apelido || currentUser?.full_name,
          latitude: location.latitude,
          longitude: location.longitude,
          foto_url,
        });
      }
      toast({ title: "Sucesso!", description: `${precoItems.length} registro(s) de preço salvos.` });
      setPrecoItems([{ ...EMPTY_PRECO_ITEM }]);
    } catch (error) {
      toast({ title: "Erro ao salvar preço", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingPreco(false);
    }
  };

  // --- VISIBILIDADE ---
  const updateVisItem = (idx, field, value) => {
    setVisItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };
  const addVisItem = () => { setVisItems(prev => [...prev, { ...EMPTY_VIS_ITEM }]); setVisExpanded(prev => [...prev, true]); };
  const removeVisItem = (idx) => { setVisItems(prev => prev.filter((_, i) => i !== idx)); setVisExpanded(prev => prev.filter((_, i) => i !== idx)); };
  const toggleVis = (idx) => setVisExpanded(prev => prev.map((v, i) => i === idx ? !v : v));

  const handleSubmitVisibilidade = async (e) => {
    e.preventDefault();
    setIsSubmittingVisibilidade(true);
    try {
      const location = await getGpsLocation();
      for (const item of visItems) {
        if (!item.produtoId || !item.tipo || !item.foto) throw new Error("Produto, tipo e foto são obrigatórios em todos os itens.");
        const foto_url = await handleFileUpload(item.foto);
        if (!foto_url) throw new Error("Upload da foto falhou. Tente novamente.");
        const produto = produtosConcorrentes.find(p => p.id === item.produtoId);
        const concorrente = concorrentes.find(c => c.id === produto.concorrenteId);
        await VisibilidadeConcorrente.create({
          produtoConcorrenteId: produto.id,
          produtoConcorrenteNome: produto.nome,
          concorrenteNome: concorrente.nome,
          clienteId: selectedClient.id,
          clienteNome: selectedClient.fantasyName,
          dataObservacao: new Date().toISOString(),
          tipo_visibilidade: item.tipo,
          descricao: item.descricao,
          observadorId: currentUser.id,
          observadorNome: currentUser?.apelido || currentUser?.full_name,
          latitude: location.latitude,
          longitude: location.longitude,
          foto_url,
        });
      }
      toast({ title: "Sucesso!", description: `${visItems.length} registro(s) de visibilidade salvos.` });
      setVisItems([{ ...EMPTY_VIS_ITEM }]);
    } catch (error) {
      toast({ title: "Erro ao salvar visibilidade", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmittingVisibilidade(false);
    }
  };

  if (!selectedClient) {
    return (
      <div className="p-4 md:p-6">
        <div className="mb-5">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center">
              <TrendingDown className="w-4 h-4 text-orange-600" />
            </div>
            <h1 className="text-lg font-bold text-slate-900">Inteligência de Mercado</h1>
          </div>
          <p className="text-xs text-slate-500 ml-11">Selecione o PDV para registrar ações do concorrente</p>
        </div>
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="h-8 w-8 text-orange-500 animate-spin" />
          </div>
        ) : (
          <ClientSearchConcorrente clients={clients} onSelectClient={setSelectedClient} title="Selecione o Ponto de Venda" />
        )}
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-4 flex items-center gap-3">
        <button onClick={() => setSelectedClient(null)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors shrink-0">
          <ChevronLeft className="w-4 h-4 text-slate-600" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
            <TrendingDown className="w-4 h-4 text-orange-600" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">Registrar Ação de Concorrente</h1>
            <p className="text-[11px] text-slate-500">Registre preços ou visibilidade observados neste PDV</p>
          </div>
        </div>
      </div>

      {/* PDV selecionado */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-5">
        <div className="h-1 bg-gradient-to-r from-orange-400 to-amber-400" />
        <div className="p-4 flex items-center gap-3">
          <div className="shrink-0 w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center">
            <Store className="w-5 h-5 text-orange-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-400 font-medium mb-0.5">PDV Selecionado</p>
            <h2 className="text-sm font-bold text-slate-900 truncate">{selectedClient.fantasyName}</h2>
            <div className="flex items-center gap-3 mt-0.5 text-[10px] text-slate-400">
              <span className="flex items-center gap-1"><Hash className="w-2.5 h-2.5" />{selectedClient.codeERP}</span>
              <span className="flex items-center gap-1"><MapPin className="w-2.5 h-2.5" />{selectedClient.city} - {selectedClient.state}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card principal */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-slate-700 to-slate-500" />
        <div className="p-5">
          <Tabs defaultValue="preco">
            <TabsList className="bg-slate-100 p-1 rounded-full h-9 inline-flex gap-0.5 w-full mb-5">
              <TabsTrigger value="preco" className="flex-1 data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-xs text-slate-500 font-medium transition-all">
                <DollarSign className="w-3.5 h-3.5 mr-1.5" />Registrar Preço
              </TabsTrigger>
              <TabsTrigger value="visibilidade" className="flex-1 data-[state=active]:bg-slate-900 data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-xs text-slate-500 font-medium transition-all">
                <Package className="w-3.5 h-3.5 mr-1.5" />Visibilidade
              </TabsTrigger>
            </TabsList>

            {/* ABA PREÇO */}
            <TabsContent value="preco" className="mt-0">
              <form onSubmit={handleSubmitPreco} className="space-y-4">
                {precoItems.map((item, idx) => {
                  const produto = produtosConcorrentes.find(p => p.id === item.produtoId);
                  const concorrente = concorrentes.find(c => c.id === item.concorrenteId);
                  const label = produto ? `${produto.nome}${produto.volume ? ` (${produto.volume})` : ''}` : concorrente ? concorrente.nome : `Produto ${idx + 1}`;
                  const isOpen = precoExpanded[idx] ?? true;
                  return (
                    <div key={idx} className="bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden">
                      {/* Header do card */}
                      <div className="flex items-center justify-between px-4 py-3 cursor-pointer select-none" onClick={() => togglePreco(idx)}>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 shrink-0">{idx + 1}</span>
                          <span className="text-xs font-semibold text-slate-800 truncate">{label}</span>
                          {item.preco && <span className="text-xs text-green-600 font-semibold shrink-0">R$ {item.preco}</span>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          {precoItems.length > 1 && (
                            <button type="button" onClick={(e) => { e.stopPropagation(); removePrecoItem(idx); }} className="w-6 h-6 rounded-full bg-red-50 hover:bg-red-100 flex items-center justify-center transition-colors">
                              <Trash2 className="w-3 h-3 text-red-500" />
                            </button>
                          )}
                          {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                        </div>
                      </div>
                      {/* Conteúdo expansível */}
                      {isOpen && (
                        <div className="px-4 pb-4 space-y-3 border-t border-slate-100">
                          <div className="space-y-1.5 pt-3">
                            <Label className="text-xs font-semibold text-slate-900">Concorrente</Label>
                            <Select value={item.concorrenteId} onValueChange={(val) => { updatePrecoItem(idx, 'concorrenteId', val); updatePrecoItem(idx, 'produtoId', ''); }}>
                              <SelectTrigger className="rounded-xl border-slate-200 h-10 text-sm bg-white"><SelectValue placeholder="Selecione o concorrente" /></SelectTrigger>
                              <SelectContent>{concorrentes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-900">Produto</Label>
                            <Select value={item.produtoId} onValueChange={(val) => updatePrecoItem(idx, 'produtoId', val)}>
                              <SelectTrigger className="rounded-xl border-slate-200 h-10 text-sm bg-white"><SelectValue placeholder="Selecione o produto" /></SelectTrigger>
                              <SelectContent>{produtosConcorrentes.filter(p => p.concorrenteId === item.concorrenteId).map(p => <SelectItem key={p.id} value={p.id}>{p.nome} ({p.volume})</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-900">Preço Observado (R$)</Label>
                            <Input type="number" step="0.01" value={item.preco} onChange={(e) => updatePrecoItem(idx, 'preco', e.target.value)} placeholder="Ex: 9.99" className="rounded-xl border-slate-200 h-10 text-sm bg-white" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-900">Observações</Label>
                            <Textarea value={item.observacoes} onChange={(e) => updatePrecoItem(idx, 'observacoes', e.target.value)} placeholder="Ex: Promoção leve 3 pague 2" className="rounded-xl border-slate-200 text-sm resize-none bg-white" rows={2} />
                          </div>
                          <FotoUploader
                            label="Foto"
                            required={false}
                            preview={item.fotoPreview}
                            onChange={(file, preview) => { updatePrecoItem(idx, 'foto', file); updatePrecoItem(idx, 'fotoPreview', preview); }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                <button type="button" onClick={addPrecoItem} className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border-2 border-dashed border-slate-300 hover:border-orange-400 hover:bg-orange-50 text-xs font-semibold text-slate-500 hover:text-orange-600 transition-all">
                  <Plus className="w-4 h-4" /> Adicionar outro produto
                </button>

                <Button type="submit" disabled={isSubmittingPreco} className="w-full rounded-full bg-slate-900 hover:bg-slate-800 text-white h-11 font-semibold text-sm mt-1">
                  {isSubmittingPreco ? <Loader2 className="animate-spin mr-2 w-4 h-4" /> : <Save className="mr-2 w-4 h-4" />}
                  Salvar {precoItems.length > 1 ? `${precoItems.length} Registros` : 'Registro'}
                </Button>
              </form>
            </TabsContent>

            {/* ABA VISIBILIDADE */}
            <TabsContent value="visibilidade" className="mt-0">
              <form onSubmit={handleSubmitVisibilidade} className="space-y-4">
                {visItems.map((item, idx) => {
                  const produto = produtosConcorrentes.find(p => p.id === item.produtoId);
                  const concorrente = concorrentes.find(c => c.id === item.concorrenteId);
                  const label = produto ? `${produto.nome}${produto.volume ? ` (${produto.volume})` : ''}` : concorrente ? concorrente.nome : `Item ${idx + 1}`;
                  const isOpen = visExpanded[idx] ?? true;
                  return (
                    <div key={idx} className="bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden">
                      {/* Header do card */}
                      <div className="flex items-center justify-between px-4 py-3 cursor-pointer select-none" onClick={() => toggleVis(idx)}>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 shrink-0">{idx + 1}</span>
                          <span className="text-xs font-semibold text-slate-800 truncate">{label}</span>
                          {item.tipo && <span className="text-[10px] bg-slate-200 text-slate-600 rounded-full px-2 py-0.5 shrink-0">{item.tipo}</span>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          {visItems.length > 1 && (
                            <button type="button" onClick={(e) => { e.stopPropagation(); removeVisItem(idx); }} className="w-6 h-6 rounded-full bg-red-50 hover:bg-red-100 flex items-center justify-center transition-colors">
                              <Trash2 className="w-3 h-3 text-red-500" />
                            </button>
                          )}
                          {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                        </div>
                      </div>
                      {/* Conteúdo expansível */}
                      {isOpen && (
                        <div className="px-4 pb-4 space-y-3 border-t border-slate-100">
                          <div className="space-y-1.5 pt-3">
                            <Label className="text-xs font-semibold text-slate-900">Concorrente</Label>
                            <Select value={item.concorrenteId} onValueChange={(val) => { updateVisItem(idx, 'concorrenteId', val); updateVisItem(idx, 'produtoId', ''); }}>
                              <SelectTrigger className="rounded-xl border-slate-200 h-10 text-sm bg-white"><SelectValue placeholder="Selecione o concorrente" /></SelectTrigger>
                              <SelectContent>{concorrentes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-900">Produto</Label>
                            <Select value={item.produtoId} onValueChange={(val) => updateVisItem(idx, 'produtoId', val)}>
                              <SelectTrigger className="rounded-xl border-slate-200 h-10 text-sm bg-white"><SelectValue placeholder="Selecione o produto" /></SelectTrigger>
                              <SelectContent>{produtosConcorrentes.filter(p => p.concorrenteId === item.concorrenteId).map(p => <SelectItem key={p.id} value={p.id}>{p.nome} ({p.volume})</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-900">Tipo de Visibilidade</Label>
                            <Select value={item.tipo} onValueChange={(val) => updateVisItem(idx, 'tipo', val)}>
                              <SelectTrigger className="rounded-xl border-slate-200 h-10 text-sm bg-white"><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Geladeira">Geladeira</SelectItem>
                                <SelectItem value="Gôndola">Gôndola</SelectItem>
                                <SelectItem value="Ponto Extra">Ponto Extra</SelectItem>
                                <SelectItem value="Material PDV">Material PDV</SelectItem>
                                <SelectItem value="Outro">Outro</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-slate-900">Descrição</Label>
                            <Textarea value={item.descricao} onChange={(e) => updateVisItem(idx, 'descricao', e.target.value)} placeholder="Descreva o que foi observado..." className="rounded-xl border-slate-200 text-sm resize-none bg-white" rows={2} />
                          </div>
                          <FotoUploader
                            label="Foto"
                            required={true}
                            preview={item.fotoPreview}
                            onChange={(file, preview) => { updateVisItem(idx, 'foto', file); updateVisItem(idx, 'fotoPreview', preview); }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                <button type="button" onClick={addVisItem} className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border-2 border-dashed border-slate-300 hover:border-orange-400 hover:bg-orange-50 text-xs font-semibold text-slate-500 hover:text-orange-600 transition-all">
                  <Plus className="w-4 h-4" /> Adicionar outro item
                </button>

                <Button type="submit" disabled={isSubmittingVisibilidade} className="w-full rounded-full bg-slate-900 hover:bg-slate-800 text-white h-11 font-semibold text-sm mt-1">
                  {isSubmittingVisibilidade ? <Loader2 className="animate-spin mr-2 w-4 h-4" /> : <Save className="mr-2 w-4 h-4" />}
                  Salvar {visItems.length > 1 ? `${visItems.length} Registros` : 'Registro'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default RegistroAcoesConcorrente;