import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { base44 } from "@/api/base44Client";
import { Criteria } from "@/entities/Criteria";
import { FotografiaSucesso } from "@/entities/FotografiaSucesso";
import {
  FileText, CheckCircle2, AlertTriangle, Loader2,
  X, ChevronRight, Sparkles, Camera, MapPin, Check, Pencil, Trash2,
  Image, FileImage, Clipboard, BarChart3, RefreshCw
} from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";

const PILARES = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];
const ESTADOS_BRASILEIROS = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
  'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
];
const PILAR_COLORS = {
  "PRESENÇA": "bg-blue-100 text-blue-800",
  "POSICIONAMENTO": "bg-green-100 text-green-800",
  "VISIBILIDADE": "bg-amber-100 text-amber-800",
  "PREÇO": "bg-red-100 text-red-800"
};

const ACCEPTED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const ACCEPTED_EXT = '.pdf,.png,.jpg,.jpeg,.webp';

// Modos de análise disponíveis
const MODOS_ANALISE = {
  FDS: 'fds',
  CIRCUITO: 'circuito'
};

function getFileIcon(file) {
  if (file.type === 'application/pdf') return <FileText className="w-4 h-4 text-red-500" />;
  return <FileImage className="w-4 h-4 text-blue-500" />;
}

// Etapas: 1=upload+estado, 2=analisando, 3=revisão, 4=importando, 5=resultado
export default function ImportarCriteriosPDFModal({ isOpen, onClose, canais, onImportSuccess }) {
  const [step, setStep] = useState(1);
  const [files, setFiles] = useState([]); // múltiplos arquivos
  const [selectedEstado, setSelectedEstado] = useState('');
  const [selectedCanalId, setSelectedCanalId] = useState('');
  const [analisando, setAnalisando] = useState(false);
  const [parseError, setParseError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [modoAnalise, setModoAnalise] = useState(MODOS_ANALISE.FDS); // novo: modo de análise

  // Resultado da IA — lista de critérios por canal/pilar
  const [iaCriterios, setIaCriterios] = useState([]); // [{canal, pilar, titulo, descricao, pontuacao, fotoObrigatoria}]
  const [iaCanaisIdentificados, setIaCanaisIdentificados] = useState([]);
  const [iaSummary, setIaSummary] = useState('');

  // Resultado do Circuito de Execução
  const [iaCircuito, setIaCircuito] = useState([]); // [{canal, PRESENÇA, POSICIONAMENTO, VISIBILIDADE, PREÇO, total}]
  const [iaCircuitoSummary, setIaCircuitoSummary] = useState('');

  // Edição inline no passo de revisão
  const [editingIdx, setEditingIdx] = useState(null);
  const [editingRow, setEditingRow] = useState(null);

  // Seleção dos critérios aprovados (índices)
  const [selecionados, setSelecionados] = useState([]);

  const [importResults, setImportResults] = useState(null);

  const fileInputRef = useRef(null);
  const dropRef = useRef(null);
  const { toast } = useToast();

  const reset = () => {
    setStep(1); setFiles([]); setSelectedEstado(''); setSelectedCanalId('');
    setAnalisando(false); setParseError(null); setIsDragging(false);
    setIaCriterios([]); setIaCanaisIdentificados([]); setIaSummary('');
    setIaCircuito([]); setIaCircuitoSummary('');
    setEditingIdx(null); setEditingRow(null); setSelecionados([]);
    setImportResults(null);
    setModoAnalise(MODOS_ANALISE.FDS);
  };

  const handleClose = () => { reset(); onClose(); };

  const addFiles = useCallback((newFiles) => {
    const MAX_SIZE_MB = 50;
    const valid = [];
    for (const f of newFiles) {
      if (!ACCEPTED_TYPES.includes(f.type)) {
        toast({ title: `Tipo não suportado: ${f.name}`, description: 'Use PDF, PNG ou JPG.', variant: "destructive" });
        continue;
      }
      if (f.size > MAX_SIZE_MB * 1024 * 1024) {
        toast({ title: `Arquivo muito grande: ${f.name}`, description: `Limite: ${MAX_SIZE_MB}MB`, variant: "destructive" });
        continue;
      }
      valid.push(f);
    }
    if (valid.length > 0) {
      setFiles(prev => {
        const existing = new Set(prev.map(f => f.name + f.size));
        const unique = valid.filter(f => !existing.has(f.name + f.size));
        return [...prev, ...unique];
      });
      setParseError(null);
    }
  }, [toast]);

  const handleFileChange = (e) => {
    if (e.target.files?.length) addFiles(Array.from(e.target.files));
  };

  const removeFile = (idx) => setFiles(prev => prev.filter((_, i) => i !== idx));

  // Drag and drop
  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) addFiles(Array.from(e.dataTransfer.files));
  };

  // Ctrl+V paste
  useEffect(() => {
    if (!isOpen || step !== 1) return;
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles = [];
      for (const item of items) {
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f) pastedFiles.push(f);
        }
      }
      if (pastedFiles.length > 0) addFiles(pastedFiles);
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, step, addFiles]);

  const handleAnalyze = async () => {
    if (!files.length) { toast({ title: "Selecione ao menos um arquivo", variant: "destructive" }); return; }
    if (!selectedEstado) { toast({ title: "Selecione o estado", variant: "destructive" }); return; }

    setAnalisando(true);
    setStep(2);
    setParseError(null);

    try {
      // 1. Upload de todos os arquivos em paralelo
      const uploadPromises = files.map(f => base44.integrations.Core.UploadFile({ file: f }));
      const uploadResults = await Promise.all(uploadPromises);
      const file_urls = uploadResults.map(r => r.file_url).filter(Boolean);

      if (!file_urls.length) throw new Error("Falha no upload dos arquivos. Tente novamente.");

      // ── MODO: CIRCUITO DE EXECUÇÃO ──────────────────────────────────────────
      if (modoAnalise === MODOS_ANALISE.CIRCUITO) {
        const result = await base44.integrations.Core.InvokeLLM({
          prompt: `Você é um especialista em Circuito de Execução da Heineken Brasil.

Analise o documento enviado (pode ser PDF ou imagem do Circuito de Execução / Quadro de Pontuação) e extraia a pontuação MÁXIMA de cada pilar FDS por canal de venda.

O Circuito de Execução define quantos pontos cada pilar (PRESENÇA, POSICIONAMENTO, VISIBILIDADE, PREÇO) vale para cada canal. Essa pontuação máxima por pilar deve ser configurada no sistema como o teto de cada canal na Fotografia de Sucesso.

Para cada canal identificado, extraia:
- canal: nome exato do canal (ex: "Bar A/B", "Restaurante", "Super A/B", etc.)
- presenca: pontuação máxima do pilar PRESENÇA (número inteiro)
- posicionamento: pontuação máxima do pilar POSICIONAMENTO (número inteiro)
- visibilidade: pontuação máxima do pilar VISIBILIDADE (número inteiro)
- preco: pontuação máxima do pilar PREÇO (número inteiro)
- total: soma total dos 4 pilares (normalmente 100, mas pode variar)
- observacoes: qualquer regra especial ou observação relevante (string opcional)

Estado: ${selectedEstado}
Extraia TODOS os canais visíveis no documento.

Forneça também:
- resumo: descrição do circuito (max 2 frases), incluindo total de canais e pontuação padrão
- canais: lista de todos os nomes de canais identificados`,
          file_urls,
          model: "claude_sonnet_4_6",
          response_json_schema: {
            type: "object",
            properties: {
              resumo: { type: "string" },
              canais: { type: "array", items: { type: "string" } },
              circuito: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    canal: { type: "string" },
                    presenca: { type: "number" },
                    posicionamento: { type: "number" },
                    visibilidade: { type: "number" },
                    preco: { type: "number" },
                    total: { type: "number" },
                    observacoes: { type: "string" }
                  },
                  required: ["canal", "presenca", "posicionamento", "visibilidade", "preco"]
                }
              }
            }
          }
        });

        if (!result?.circuito?.length) {
          throw new Error("A IA não identificou pontuações por canal no documento. Verifique se é um Circuito de Execução válido.");
        }

        const normalized = result.circuito.map(c => ({
          canal: c.canal || '',
          presenca: Number(c.presenca) || 0,
          posicionamento: Number(c.posicionamento) || 0,
          visibilidade: Number(c.visibilidade) || 0,
          preco: Number(c.preco) || 0,
          total: Number(c.total) || (Number(c.presenca) + Number(c.posicionamento) + Number(c.visibilidade) + Number(c.preco)),
          observacoes: c.observacoes || ''
        }));

        setIaCircuito(normalized);
        setIaCircuitoSummary(result.resumo || '');
        setIaCanaisIdentificados(result.canais || normalized.map(c => c.canal));
        setStep(3);
        return;
      }

      // ── MODO: FDS CRITÉRIOS ─────────────────────────────────────────────────
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é um especialista em programas de Fotografia de Sucesso (FDS) da Heineken Brasil.

Analise os arquivos enviados (podem ser PDFs ou imagens/prints) e extraia TODOS os critérios de avaliação de TODOS os canais identificados nos documentos.
O documento pode conter dezenas de canais diferentes (Bar A/B, Bar C/D, Restaurante A/B, Super A/B, Hiper, Adega, etc.) — extraia critérios de TODOS eles.

ESTRUTURA DA FDS:
Cada canal tem 4 pilares de avaliação:
1. PRESENÇA: SKUs obrigatórios por categoria (Premium, Mainstream, Craft, Cerveja 0.0, NAB) com pontuações individuais
2. VISIBILIDADE: Materiais de ativação (Impacto=luminoso/quadro, Serviço=balde/cervegela, Gráfico=cartaz/cardápio) com marcas e regras
3. POSICIONAMENTO: Regras de geladeira (marca dominante, prateleiras, % de espaço) — modelo ideal e cálculo de pontuação
4. PREÇO: Regra geral de precificação dos SKUs do P de Presença

Para cada critério, extraia:
- canal: nome EXATO do canal/subcanal
- pilar: exatamente um de: PRESENÇA, POSICIONAMENTO, VISIBILIDADE, PREÇO
- titulo: título curto e descritivo
- descricao: descrição completa com todas as regras, condições e exceções relevantes
- pontuacao: valor numérico exato em pontos (número inteiro)
- fotoObrigatoria: true se o critério exige foto comprobatória
- marcaDominante: marca dominante do canal para esse critério (pode ser null)
- subcanal: subcanal identificado (pode ser null)

Regras importantes:
- Quando a pontuação for dividida (ex: "50% da pontuação"), calcule o valor absoluto com base no total do canal
- Extraia TODOS os canais visíveis no documento, não apenas os primeiros

Estado do programa FDS: ${selectedEstado}
Ano: 2025

Também forneça:
- canais: lista de todos os nomes de canais/subcanais identificados
- resumo: descrição do documento (max 3 frases)`,
        file_urls,
        model: "gpt_5",
        response_json_schema: {
          type: "object",
          properties: {
            resumo: { type: "string" },
            canais: { type: "array", items: { type: "string" } },
            criterios: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  canal: { type: "string" },
                  pilar: { type: "string", enum: PILARES },
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  pontuacao: { type: "number" },
                  fotoObrigatoria: { type: "boolean" },
                  marcaDominante: { type: "string" },
                  subcanal: { type: "string" }
                },
                required: ["canal", "pilar", "titulo", "pontuacao"]
              }
            }
          }
        }
      });

      if (!result?.criterios?.length) {
        const detalhe = result?.resumo ? ` Resumo da IA: "${result.resumo}"` : '';
        throw new Error(`A IA não identificou critérios nos arquivos. Verifique se os arquivos contêm informações sobre Fotografia de Sucesso.${detalhe}`);
      }

      const normalized = result.criterios.map((c, i) => ({
        ...c,
        _idx: i,
        pilar: PILARES.find(p => (c.pilar || '').toUpperCase().includes(p)) || c.pilar || 'PRESENÇA',
        pontuacao: Number(c.pontuacao) || 0,
        fotoObrigatoria: !!c.fotoObrigatoria,
        canal: c.canal || 'Geral',
        descricao: c.descricao || '',
        titulo: c.titulo || '',
        marcaDominante: c.marcaDominante || '',
        subcanal: c.subcanal || '',
      }));

      setIaCriterios(normalized);
      setIaCanaisIdentificados(result.canais || [...new Set(normalized.map(c => c.canal))]);
      setIaSummary(result.resumo || '');
      setSelecionados(normalized.map((_, i) => i));
      setStep(3);
    } catch (err) {
      console.error("Erro ao analisar arquivos com IA:", err);
      setParseError(err.message || "Erro ao analisar o arquivo. Tente novamente.");
      setStep(1);
    } finally {
      setAnalisando(false);
    }
  };

  const toggleSelecionado = (idx) => {
    setSelecionados(prev => prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]);
  };
  const toggleAll = () => {
    setSelecionados(prev => prev.length === iaCriterios.length ? [] : iaCriterios.map((_, i) => i));
  };

  const startEdit = (idx) => {
    setEditingIdx(idx);
    setEditingRow({ ...iaCriterios[idx] });
  };
  const saveEdit = () => {
    setIaCriterios(prev => prev.map((c, i) => i === editingIdx ? { ...editingRow } : c));
    setEditingIdx(null);
    setEditingRow(null);
  };
  const deleteRow = (idx) => {
    setIaCriterios(prev => prev.filter((_, i) => i !== idx));
    setSelecionados(prev => prev.filter(i => i !== idx).map(i => i > idx ? i - 1 : i));
    if (editingIdx === idx) { setEditingIdx(null); setEditingRow(null); }
  };

  // Aplica pontuações do Circuito de Execução nas FDS cadastradas
  const handleAplicarCircuito = async () => {
    if (!iaCircuito.length) return;
    setStep(4);

    let atualizados = 0, criados = 0, erros = 0;
    const detalhes = [];

    try {
      for (const linha of iaCircuito) {
        // Encontrar canal cadastrado
        const canalObj = canais.find(c =>
          c.nome.toLowerCase().includes(linha.canal.toLowerCase()) ||
          linha.canal.toLowerCase().includes(c.nome.toLowerCase())
        );

        if (!canalObj) {
          detalhes.push({ canal: linha.canal, acao: 'erro', erro: 'Canal não encontrado no sistema' });
          erros++;
          continue;
        }

        const maxPontosPorPilar = {
          "PRESENÇA": linha.presenca,
          "POSICIONAMENTO": linha.posicionamento,
          "VISIBILIDADE": linha.visibilidade,
          "PREÇO": linha.preco
        };

        try {
          // Buscar FDS existentes para este canal + estado
          const existentes = await FotografiaSucesso.filter({ canalId: canalObj.id, estado: selectedEstado });

          if (existentes.length > 0) {
            // Atualizar todas as FDS deste canal/estado
            for (const fds of existentes) {
              await FotografiaSucesso.update(fds.id, { maxPontosPorPilar });
              atualizados++;
            }
            detalhes.push({ canal: linha.canal, acao: 'atualizado', qtd: existentes.length, pontos: maxPontosPorPilar });
          } else {
            // Criar nova FDS com pontuação máxima definida
            await FotografiaSucesso.create({
              canalId: canalObj.id,
              canalNome: canalObj.nome,
              estado: selectedEstado,
              descricaoGeral: `FDS ${canalObj.nome} - ${selectedEstado} (Circuito de Execução)`,
              status: 'ativo',
              maxPontosPorPilar
            });
            criados++;
            detalhes.push({ canal: linha.canal, acao: 'criado', pontos: maxPontosPorPilar });
          }
        } catch (e) {
          erros++;
          detalhes.push({ canal: linha.canal, acao: 'erro', erro: e.message });
        }
      }

      setImportResults({ created: criados, errors: erros, fdsCreated: criados, atualizados, detalhes, canais: iaCircuito.map(c => c.canal), modo: 'circuito' });
      setStep(5);
      if (onImportSuccess) onImportSuccess();
    } catch (e) {
      toast({ title: "Erro ao aplicar circuito", description: e.message, variant: "destructive" });
      setStep(3);
    }
  };

  const handleImport = async () => {
    const toImport = iaCriterios.filter((_, i) => selecionados.includes(i));
    if (!toImport.length) { toast({ title: "Nenhum critério selecionado", variant: "destructive" }); return; }

    // Agrupar por canal
    const byCanal = {};
    toImport.forEach(c => {
      if (!byCanal[c.canal]) byCanal[c.canal] = [];
      byCanal[c.canal].push(c);
    });

    setStep(4);
    let created = 0, errors = 0, fdsCreated = 0;
    const detalhes = [];

    try {
      for (const [canalNome, criterios] of Object.entries(byCanal)) {
        // Encontrar canal cadastrado (match por nome)
        const canalObj = canais.find(c =>
          c.nome.toLowerCase().includes(canalNome.toLowerCase()) ||
          canalNome.toLowerCase().includes(c.nome.toLowerCase())
        ) || (selectedCanalId ? canais.find(c => c.id === selectedCanalId) : null);

        if (!canalObj) {
          detalhes.push({ canal: canalNome, acao: 'erro', erro: 'Canal não encontrado no sistema' });
          errors++;
          continue;
        }

        try {
          // Verificar/criar FDS
          const existentes = await FotografiaSucesso.filter({ canalId: canalObj.id, estado: selectedEstado });
          let fdsId;
          if (existentes.length > 0) {
            fdsId = existentes[0].id;
            detalhes.push({ canal: canalNome, estado: selectedEstado, acao: 'usou FDS existente' });
          } else {
            const novoFds = await FotografiaSucesso.create({
              canalId: canalObj.id,
              canalNome: canalObj.nome,
              estado: selectedEstado,
              descricaoGeral: `FDS ${canalObj.nome} - ${selectedEstado} (Importado via PDF)`,
              status: 'ativo'
            });
            fdsId = novoFds.id;
            fdsCreated++;
            detalhes.push({ canal: canalNome, estado: selectedEstado, acao: 'criou novo FDS' });
          }

          for (let i = 0; i < criterios.length; i++) {
            const c = criterios[i];
            await Criteria.create({
              fotografiaSucessoId: fdsId,
              title: c.titulo,
              description: c.descricao,
              pillar: c.pilar,
              weight: c.pontuacao,
              imageRequired: c.fotoObrigatoria,
              order: i
            });
            created++;
          }
        } catch (e) {
          errors++;
          detalhes.push({ canal: canalNome, acao: 'erro', erro: e.message });
        }
      }

      setImportResults({ created, errors, fdsCreated, detalhes, canais: Object.keys(byCanal) });
      setStep(5);
      if (onImportSuccess) onImportSuccess();
    } catch (e) {
      toast({ title: "Erro na importação", description: e.message, variant: "destructive" });
      setStep(3);
    }
  };

  const STEPS = ['Upload', 'Analisando', 'Revisão', 'Importando', 'Resultado'];

  const totalPontos = iaCriterios
    .filter((_, i) => selecionados.includes(i))
    .reduce((s, c) => s + (c.pontuacao || 0), 0);

  const canaisIdentificados = [...new Set(iaCriterios.map(c => c.canal))];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()} modal>
      <DialogContent className="sm:max-w-4xl h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-violet-50 to-purple-50 flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-lg text-purple-800">
            <Sparkles className="w-5 h-5 text-purple-600" />
            Importar Critérios FDS via PDF (IA)
          </DialogTitle>
          <p className="text-sm text-slate-500 mt-0.5">
            A IA lê o PDF, identifica critérios por canal e pilar, e você revisa antes de importar.
          </p>
          {/* Steps */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {STEPS.map((s, i) => (
              <React.Fragment key={s}>
                <div className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                  step === i + 1 ? 'bg-purple-600 text-white' :
                  step > i + 1 ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400'
                }`}>
                  {step > i + 1 ? <CheckCircle2 className="w-3 h-3" /> : <span>{i + 1}</span>}
                  <span>{s}</span>
                </div>
                {i < STEPS.length - 1 && <ChevronRight className="w-3 h-3 text-slate-300" />}
              </React.Fragment>
            ))}
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 px-6 py-5">

          {/* STEP 1: Upload */}
          {step === 1 && (
            <div className="space-y-5">

              {/* Seletor de modo de análise */}
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-2">Tipo de análise</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setModoAnalise(MODOS_ANALISE.FDS)}
                    className={`flex flex-col items-start gap-1 p-3 rounded-xl border-2 text-left transition-all ${
                      modoAnalise === MODOS_ANALISE.FDS
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-slate-200 hover:border-purple-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className={`w-4 h-4 ${modoAnalise === MODOS_ANALISE.FDS ? 'text-purple-600' : 'text-slate-400'}`} />
                      <span className={`text-sm font-semibold ${modoAnalise === MODOS_ANALISE.FDS ? 'text-purple-800' : 'text-slate-600'}`}>
                        Critérios FDS
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Importa critérios individuais por canal e pilar</p>
                  </button>
                  <button
                    onClick={() => setModoAnalise(MODOS_ANALISE.CIRCUITO)}
                    className={`flex flex-col items-start gap-1 p-3 rounded-xl border-2 text-left transition-all ${
                      modoAnalise === MODOS_ANALISE.CIRCUITO
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-slate-200 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <BarChart3 className={`w-4 h-4 ${modoAnalise === MODOS_ANALISE.CIRCUITO ? 'text-amber-600' : 'text-slate-400'}`} />
                      <span className={`text-sm font-semibold ${modoAnalise === MODOS_ANALISE.CIRCUITO ? 'text-amber-800' : 'text-slate-600'}`}>
                        Circuito de Execução
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Analisa pontuação máxima por pilar e atualiza FDS</p>
                  </button>
                </div>
                {modoAnalise === MODOS_ANALISE.CIRCUITO && (
                  <div className="mt-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-700">
                    <strong>Circuito de Execução:</strong> A IA lê o quadro de pontuação dos indicadores e atualiza automaticamente a pontuação máxima por pilar (Presença, Posicionamento, Visibilidade e Preço) de cada canal/FDS cadastrado.
                  </div>
                )}
              </div>

              {/* Upload área */}
              <div
                ref={dropRef}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-purple-500 bg-purple-50 scale-[1.01]'
                    : 'border-purple-300 hover:border-purple-500 hover:bg-purple-50'
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input ref={fileInputRef} type="file" accept={ACCEPTED_EXT} multiple className="hidden" onChange={handleFileChange} />
                <div className="flex flex-col items-center gap-2">
                  <div className="flex gap-2 justify-center">
                    <FileText className="w-8 h-8 text-red-400" />
                    <Image className="w-8 h-8 text-blue-400" />
                  </div>
                  <p className="text-slate-700 font-medium">Clique, arraste ou cole (Ctrl+V) arquivos aqui</p>
                  <p className="text-slate-400 text-sm">PDF, PNG, JPG — múltiplos arquivos — até 50MB cada</p>
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-purple-600 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                    <Clipboard className="w-3 h-3" />
                    Ctrl+V para colar prints diretamente
                  </div>
                </div>
              </div>

              {/* Lista de arquivos selecionados */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-600">{files.length} arquivo(s) selecionado(s):</p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {files.map((f, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        {getFileIcon(f)}
                        <span className="flex-1 text-sm text-slate-700 truncate">{f.name}</span>
                        <span className="text-xs text-slate-400">{(f.size / 1024).toFixed(0)} KB</span>
                        <button onClick={(e) => { e.stopPropagation(); removeFile(idx); }} className="text-slate-400 hover:text-red-500 ml-1">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    className="text-xs text-purple-600 hover:underline"
                    onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                  >
                    + Adicionar mais arquivos
                  </button>
                </div>
              )}

              {/* Seleção de Estado */}
              <div>
                <h3 className="font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-purple-600" />
                  Estado do programa FDS <span className="text-red-500">*</span>
                </h3>
                <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
                  {ESTADOS_BRASILEIROS.map(est => (
                    <button
                      key={est}
                      onClick={() => setSelectedEstado(est)}
                      className={`p-1.5 rounded text-xs font-medium transition-all ${
                        selectedEstado === est
                          ? 'bg-purple-600 text-white shadow'
                          : 'bg-slate-100 text-slate-600 hover:bg-purple-100 hover:text-purple-700'
                      }`}
                    >
                      {est}
                    </button>
                  ))}
                </div>
              </div>

              {/* Canal fallback (caso IA não identifique) */}
              <div>
                <h3 className="font-semibold text-slate-700 mb-2">Canal padrão (caso não identificado pela IA)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {canais.map(c => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCanalId(prev => prev === c.id ? '' : c.id)}
                      className={`p-2.5 rounded-lg border-2 text-left text-sm transition-all ${
                        selectedCanalId === c.id
                          ? 'border-purple-500 bg-purple-50 text-purple-800 font-semibold'
                          : 'border-slate-200 hover:border-purple-300 text-slate-700'
                      }`}
                    >
                      {c.nome}
                    </button>
                  ))}
                </div>
              </div>

              {parseError && (
                <Alert variant="destructive">
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>{parseError}</AlertDescription>
                </Alert>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                <strong>Como funciona:</strong> A IA lê os arquivos (PDFs ou prints/imagens), identifica automaticamente os critérios, canais, pilares e pontuações, e apresenta um resumo para você revisar e aprovar antes de salvar. Você pode enviar vários arquivos de uma vez.
              </div>
            </div>
          )}

          {/* STEP 2: Analisando */}
          {step === 2 && (
            <div className="flex flex-col items-center justify-center py-20 gap-5">
              <div className="relative">
                {modoAnalise === MODOS_ANALISE.CIRCUITO
                  ? <BarChart3 className="w-16 h-16 text-amber-400" />
                  : <Sparkles className="w-16 h-16 text-purple-400" />
                }
                <Loader2 className={`w-8 h-8 animate-spin absolute -bottom-1 -right-1 ${modoAnalise === MODOS_ANALISE.CIRCUITO ? 'text-amber-600' : 'text-purple-600'}`} />
              </div>
              <h3 className="text-xl font-semibold text-slate-700">
                {modoAnalise === MODOS_ANALISE.CIRCUITO ? 'Analisando Circuito de Execução...' : 'Analisando arquivos com IA...'}
              </h3>
              <p className="text-slate-500 text-sm text-center max-w-sm">
                {modoAnalise === MODOS_ANALISE.CIRCUITO
                  ? `A IA está extraindo a pontuação máxima por pilar de cada canal nos ${files.length} arquivo(s). Aguarde até 45 segundos.`
                  : `A IA está lendo ${files.length} arquivo(s), identificando critérios, canais, pilares e pontuações. Isso pode levar até 60 segundos.`
                }
              </p>
            </div>
          )}

          {/* STEP 3: Revisão Circuito de Execução */}
          {step === 3 && modoAnalise === MODOS_ANALISE.CIRCUITO && (
            <div className="space-y-4">
              {iaCircuitoSummary && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-3">
                  <BarChart3 className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-800">{iaCircuitoSummary}</p>
                </div>
              )}

              {/* Métricas */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white border rounded-lg p-3 text-center shadow-sm">
                  <p className="text-2xl font-bold text-amber-700">{iaCircuito.length}</p>
                  <p className="text-xs text-slate-500">canais identificados</p>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center shadow-sm">
                  <p className="text-2xl font-bold text-green-600">
                    {iaCircuito.filter(c => canais.find(ca =>
                      ca.nome.toLowerCase().includes(c.canal.toLowerCase()) ||
                      c.canal.toLowerCase().includes(ca.nome.toLowerCase())
                    )).length}
                  </p>
                  <p className="text-xs text-slate-500">canais no sistema</p>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center shadow-sm">
                  <p className="text-2xl font-bold text-blue-600">
                    {iaCircuito.length > 0 ? Math.round(iaCircuito.reduce((s, c) => s + c.total, 0) / iaCircuito.length) : 0}pt
                  </p>
                  <p className="text-xs text-slate-500">média por canal</p>
                </div>
              </div>

              {/* Tabela de pontuações por canal */}
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-xs text-slate-500 uppercase">
                      <th className="text-left px-3 py-2.5">Canal</th>
                      <th className="text-center px-2 py-2.5 w-24">
                        <span className="text-blue-600">PRESENÇA</span>
                      </th>
                      <th className="text-center px-2 py-2.5 w-28">
                        <span className="text-green-600">POSIC.</span>
                      </th>
                      <th className="text-center px-2 py-2.5 w-24">
                        <span className="text-amber-600">VISIB.</span>
                      </th>
                      <th className="text-center px-2 py-2.5 w-20">
                        <span className="text-red-600">PREÇO</span>
                      </th>
                      <th className="text-center px-2 py-2.5 w-20 font-bold">TOTAL</th>
                      <th className="text-center px-2 py-2.5 w-20">Sistema</th>
                    </tr>
                  </thead>
                  <tbody>
                    {iaCircuito.map((linha, i) => {
                      const canalNoCadastro = canais.find(ca =>
                        ca.nome.toLowerCase().includes(linha.canal.toLowerCase()) ||
                        linha.canal.toLowerCase().includes(ca.nome.toLowerCase())
                      );
                      return (
                        <tr key={i} className="border-t hover:bg-slate-50 transition-colors">
                          <td className="px-3 py-2.5">
                            <span className="font-medium text-slate-800">{linha.canal}</span>
                            {linha.observacoes && (
                              <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{linha.observacoes}</p>
                            )}
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <Badge className="bg-blue-100 text-blue-800 font-mono">{linha.presenca}pt</Badge>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <Badge className="bg-green-100 text-green-800 font-mono">{linha.posicionamento}pt</Badge>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <Badge className="bg-amber-100 text-amber-800 font-mono">{linha.visibilidade}pt</Badge>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <Badge className="bg-red-100 text-red-800 font-mono">{linha.preco}pt</Badge>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <span className="font-bold text-slate-700">{linha.total}pt</span>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            {canalNoCadastro
                              ? <Badge className="bg-green-100 text-green-700 text-[10px]">✓ Encontrado</Badge>
                              : <Badge className="bg-red-100 text-red-700 text-[10px]">⚠ Não encontrado</Badge>
                            }
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Alert className="border-amber-200 bg-amber-50">
                <RefreshCw className="w-4 h-4 text-amber-600" />
                <AlertDescription className="text-amber-700 text-xs">
                  Ao confirmar, o sistema irá atualizar a pontuação máxima por pilar em todas as FDS cadastradas para os canais identificados (estado: <strong>{selectedEstado}</strong>). FDS inexistentes serão criadas automaticamente.
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* STEP 3: Revisão FDS */}
          {step === 3 && modoAnalise === MODOS_ANALISE.FDS && (
            <div className="space-y-4">
              {/* Resumo IA */}
              {iaSummary && (
                <div className="bg-violet-50 border border-violet-200 rounded-lg p-3 flex gap-3">
                  <Sparkles className="w-5 h-5 text-violet-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-violet-800">{iaSummary}</p>
                </div>
              )}

              {/* Cards de métricas */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border rounded-lg p-3 text-center shadow-sm">
                  <p className="text-2xl font-bold text-purple-700">{iaCriterios.length}</p>
                  <p className="text-xs text-slate-500">critérios identificados</p>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center shadow-sm">
                  <p className="text-2xl font-bold text-blue-600">{canaisIdentificados.length}</p>
                  <p className="text-xs text-slate-500">canais identificados</p>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center shadow-sm">
                  <p className="text-2xl font-bold text-green-600">{selecionados.length}</p>
                  <p className="text-xs text-slate-500">selecionados</p>
                </div>
                <div className="bg-white border rounded-lg p-3 text-center shadow-sm">
                  <p className="text-2xl font-bold text-emerald-600">{totalPontos}pt</p>
                  <p className="text-xs text-slate-500">pontos totais selecionados</p>
                </div>
              </div>

              {/* Canais identificados com contagem de critérios */}
              <div>
                <p className="text-sm font-semibold text-slate-600 mb-1.5">Canais identificados:</p>
                <div className="flex gap-2 flex-wrap">
                  {canaisIdentificados.map(c => {
                    const qtd = iaCriterios.filter(cr => cr.canal === c).length;
                    const canalNoCadastro = canais.find(ca =>
                      ca.nome.toLowerCase().includes(c.toLowerCase()) ||
                      c.toLowerCase().includes(ca.nome.toLowerCase())
                    );
                    return (
                      <Badge key={c} className={`text-[11px] gap-1 ${canalNoCadastro ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                        {canalNoCadastro ? '✓' : '⚠'} {c} ({qtd})
                      </Badge>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  ✓ = canal encontrado no sistema &nbsp;|&nbsp; ⚠ = canal não encontrado (use o canal padrão ou ajuste o nome)
                </p>
              </div>

              {/* Tabela de critérios por pilar */}
              <Tabs defaultValue={PILARES[0]}>
                <div className="flex items-center justify-between mb-1">
                  <TabsList className="h-auto">
                    {PILARES.map(p => {
                      const count = iaCriterios.filter(c => c.pilar === p).length;
                      return (
                        <TabsTrigger key={p} value={p} className="text-xs px-2 py-1.5">
                          {p} {count > 0 && <Badge className={`ml-1 ${PILAR_COLORS[p]} text-[10px] px-1`}>{count}</Badge>}
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                  <button onClick={toggleAll} className="text-xs text-purple-600 hover:underline">
                    {selecionados.length === iaCriterios.length ? 'Desmarcar todos' : 'Selecionar todos'}
                  </button>
                </div>

                {PILARES.map(pilar => {
                  const rows = iaCriterios.map((c, i) => ({ ...c, _globalIdx: i })).filter(c => c.pilar === pilar);
                  return (
                    <TabsContent key={pilar} value={pilar} className="mt-2">
                      {rows.length === 0 ? (
                        <p className="text-slate-400 text-sm text-center py-6">Nenhum critério identificado para {pilar}</p>
                      ) : (
                        <div className="border rounded-lg overflow-hidden">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-slate-50 text-xs text-slate-500 uppercase">
                                <th className="w-8 p-2"></th>
                                <th className="text-left px-3 py-2">Título</th>
                                <th className="text-left px-3 py-2 w-32">Canal</th>
                                <th className="text-left px-3 py-2">Descrição</th>
                                <th className="text-center px-2 py-2 w-20">Pts</th>
                                <th className="text-center px-2 py-2 w-14"><Camera className="w-3.5 h-3.5 inline" /></th>
                                <th className="w-16 p-2"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((row) => {
                                const idx = row._globalIdx;
                                const isEditing = editingIdx === idx;
                                const checked = selecionados.includes(idx);
                                return (
                                  <tr key={idx} className={`border-t transition-colors ${!checked ? 'opacity-40' : isEditing ? 'bg-amber-50' : 'hover:bg-slate-50'}`}>
                                    <td className="p-2 text-center">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleSelecionado(idx)}
                                        className="rounded"
                                      />
                                    </td>
                                    <td className="px-3 py-2">
                                      {isEditing ? (
                                        <Input value={editingRow.titulo} onChange={e => setEditingRow(p => ({ ...p, titulo: e.target.value }))} className="h-7 text-xs" />
                                      ) : (
                                        <span className="font-medium text-slate-800">{row.titulo}</span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2">
                                      {isEditing ? (
                                        <Input value={editingRow.canal} onChange={e => setEditingRow(p => ({ ...p, canal: e.target.value }))} className="h-7 text-xs" />
                                      ) : (
                                        <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[11px]">{row.canal}</Badge>
                                      )}
                                    </td>
                                    <td className="px-3 py-2">
                                      {isEditing ? (
                                        <Input value={editingRow.descricao} onChange={e => setEditingRow(p => ({ ...p, descricao: e.target.value }))} className="h-7 text-xs" placeholder="Descrição" />
                                      ) : (
                                        <span className="text-xs text-slate-400 line-clamp-1">{row.descricao || '—'}</span>
                                      )}
                                    </td>
                                    <td className="px-2 py-2 text-center">
                                      {isEditing ? (
                                        <Input type="number" min="1" value={editingRow.pontuacao} onChange={e => setEditingRow(p => ({ ...p, pontuacao: parseInt(e.target.value) || 0 }))} className="h-7 text-xs text-center w-14 mx-auto" />
                                      ) : (
                                        <Badge className="bg-purple-100 text-purple-800 font-mono text-xs">{row.pontuacao}pt</Badge>
                                      )}
                                    </td>
                                    <td className="px-2 py-2 text-center">
                                      {isEditing ? (
                                        <input type="checkbox" checked={editingRow.fotoObrigatoria} onChange={e => setEditingRow(p => ({ ...p, fotoObrigatoria: e.target.checked }))} className="rounded" />
                                      ) : (
                                        row.fotoObrigatoria ? <Camera className="w-4 h-4 text-blue-500 mx-auto" /> : <span className="text-slate-300 text-xs">—</span>
                                      )}
                                    </td>
                                    <td className="px-2 py-2">
                                      <div className="flex gap-1 justify-center">
                                        {isEditing ? (
                                          <>
                                            <button onClick={saveEdit} className="p-1 rounded hover:bg-green-100 text-green-600"><Check className="w-3.5 h-3.5" /></button>
                                            <button onClick={() => setEditingIdx(null)} className="p-1 rounded hover:bg-slate-100 text-slate-400"><X className="w-3.5 h-3.5" /></button>
                                          </>
                                        ) : (
                                          <>
                                            <button onClick={() => startEdit(idx)} className="p-1 rounded hover:bg-purple-100 text-slate-400 hover:text-purple-600"><Pencil className="w-3.5 h-3.5" /></button>
                                            <button onClick={() => deleteRow(idx)} className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                                          </>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </TabsContent>
                  );
                })}
              </Tabs>

              <Alert className="border-amber-200 bg-amber-50">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <AlertDescription className="text-amber-700 text-xs">
                  Revise os critérios identificados pela IA. Desmarque os incorretos, edite os que precisar e depois clique em "Aprovar e Importar".
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* STEP 4: Importando */}
          {step === 4 && (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 className="w-14 h-14 text-purple-600 animate-spin" />
              <h3 className="text-xl font-semibold text-slate-700">Importando critérios...</h3>
              <p className="text-slate-500 text-sm">Criando programas FDS e critérios no sistema.</p>
            </div>
          )}

          {/* STEP 5: Resultado */}
          {step === 5 && importResults && (
            <div className="space-y-4">
              <div className={`rounded-xl p-6 text-center ${importResults.errors === 0 ? 'bg-green-50 border-2 border-green-200' : 'bg-amber-50 border-2 border-amber-200'}`}>
                <CheckCircle2 className={`w-12 h-12 mx-auto mb-3 ${importResults.errors === 0 ? 'text-green-600' : 'text-amber-500'}`} />
                <h3 className="text-xl font-bold text-slate-800 mb-3">
                  {importResults.modo === 'circuito' ? 'Circuito Aplicado!' : 'Importação Concluída!'}
                </h3>
                <div className="flex justify-center gap-8 flex-wrap">
                  {importResults.modo === 'circuito' ? (
                    <>
                      <div><p className="text-2xl font-bold text-amber-700">{importResults.atualizados}</p><p className="text-xs text-slate-500">FDS atualizadas</p></div>
                      <div><p className="text-2xl font-bold text-green-700">{importResults.fdsCreated}</p><p className="text-xs text-slate-500">FDS criadas</p></div>
                      <div><p className="text-2xl font-bold text-blue-700">{importResults.canais.length}</p><p className="text-xs text-slate-500">canais</p></div>
                    </>
                  ) : (
                    <>
                      <div><p className="text-2xl font-bold text-purple-700">{importResults.created}</p><p className="text-xs text-slate-500">critérios criados</p></div>
                      <div><p className="text-2xl font-bold text-green-700">{importResults.fdsCreated}</p><p className="text-xs text-slate-500">FDS criados</p></div>
                      <div><p className="text-2xl font-bold text-blue-700">{importResults.canais.length}</p><p className="text-xs text-slate-500">canais</p></div>
                    </>
                  )}
                  {importResults.errors > 0 && <div><p className="text-2xl font-bold text-red-600">{importResults.errors}</p><p className="text-xs text-slate-500">erros</p></div>}
                </div>
              </div>
              <h4 className="font-semibold text-slate-700 text-sm">Detalhes por canal:</h4>
              <div className="space-y-1.5">
                {importResults.detalhes.map((d, i) => (
                  <div key={i} className={`flex items-center justify-between p-2.5 rounded-lg text-sm ${d.acao === 'erro' ? 'bg-red-50 text-red-700' : 'bg-slate-50'}`}>
                    <Badge className="bg-blue-100 text-blue-700 shrink-0">{d.canal}</Badge>
                    <span className="flex-1 ml-3 text-xs text-slate-600">
                      {d.acao === 'atualizado' && `✅ ${d.qtd} FDS atualizada(s) — P:${d.pontos?.PRESENÇA}pt · Pos:${d.pontos?.POSICIONAMENTO}pt · V:${d.pontos?.VISIBILIDADE}pt · Pr:${d.pontos?.PREÇO}pt`}
                      {d.acao === 'criado' && `🆕 Nova FDS criada — P:${d.pontos?.PRESENÇA}pt · Pos:${d.pontos?.POSICIONAMENTO}pt · V:${d.pontos?.VISIBILIDADE}pt · Pr:${d.pontos?.PREÇO}pt`}
                      {d.acao === 'criou novo FDS' && '✅ Novo FDS criado + critérios importados'}
                      {d.acao === 'usou FDS existente' && '🔄 FDS existente + critérios adicionados'}
                      {d.acao === 'erro' && `❌ ${d.erro}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </ScrollArea>

        <DialogFooter className="px-6 py-3 border-t bg-slate-50 flex-shrink-0 flex justify-between">
          <Button variant="outline" onClick={handleClose}>
            {step === 5 ? 'Fechar' : <><X className="w-4 h-4 mr-1" />Cancelar</>}
          </Button>
          <div className="flex gap-2">
            {step === 1 && (
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white"
                onClick={handleAnalyze}
                disabled={!files.length || !selectedEstado}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Analisar com IA
              </Button>
            )}
            {step === 3 && modoAnalise === MODOS_ANALISE.FDS && (
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={handleImport}
                disabled={selecionados.length === 0}
              >
                <Check className="w-4 h-4 mr-2" />
                Aprovar e Importar ({selecionados.length} critérios)
              </Button>
            )}
            {step === 3 && modoAnalise === MODOS_ANALISE.CIRCUITO && (
              <Button
                className="bg-amber-600 hover:bg-amber-700 text-white"
                onClick={handleAplicarCircuito}
                disabled={!iaCircuito.length}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Aplicar Pontuações nas FDS ({iaCircuito.length} canais)
              </Button>
            )}
            {step === 5 && (
              <Button variant="outline" onClick={reset} className="border-purple-400 text-purple-700 hover:bg-purple-50">
                Nova importação
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}