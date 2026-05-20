import React, { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, FileUp, CheckCircle, AlertTriangle, Download, AlertCircle,
  UserX, ChevronRight, ChevronDown, BookOpen, ArrowRight, Shuffle
} from 'lucide-react';
import { Client } from '@/entities/Client';
import { Revenda } from '@/entities/Revenda';
import { User } from '@/entities/User';
import { Canal } from '@/entities/Canal';
import { PrioritizationMatrix } from '@/entities/PrioritizationMatrix';
import { base44 } from '@/api/base44Client';
import { useToast } from "@/components/ui/use-toast";
import { Progress } from "@/components/ui/progress";

// ─── Normalização ────────────────────────────────────────────────────────────
// Remove acentos, caracteres especiais (/, -, _, espaços) → alfanumérico minúsculo puro
const normalizeVal = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');      // remove tudo que não for letra/número

// Correspondência exata normalizada (canal, matriz)
const findMatchExact = (fv, list) =>
  list.find(rv => normalizeVal(rv) === normalizeVal(fv)) || null;

// Correspondência com fallback de contenção (dia_visita: "terca-feira" → "terca")
const findMatchFuzzy = (fv, list) => {
  const exact = findMatchExact(fv, list);
  if (exact) return exact;
  const normFv = normalizeVal(fv);
  // O valor cadastrado está contido no valor do arquivo (ex: "terca" em "tercafeira")
  const partials = list.filter(rv => {
    const n = normalizeVal(rv);
    return normFv.includes(n) && n.length >= 4;
  });
  return partials.length === 1 ? partials[0] : null;
};

const DIA_VISITA_ENUM = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];

// Mapeamento explícito para dia_visita — cobre: acentos, "-feira", abreviações
const DIA_VISITA_PATTERNS = [
  { key: 'segunda', patterns: ['segunda', 'seg'] },
  { key: 'terca',   patterns: ['terca', 'ter'] },   // "terça" → normalizeVal → "terca"
  { key: 'quarta',  patterns: ['quarta', 'qua'] },
  { key: 'quinta',  patterns: ['quinta', 'qui'] },
  { key: 'sexta',   patterns: ['sexta', 'sex'] },
  { key: 'sabado',  patterns: ['sabado', 'sab'] },  // "sábado" → normalizeVal → "sabado"
  { key: 'domingo', patterns: ['domingo', 'dom'] },
];

const matchDiaVisita = (fv) => {
  const norm = normalizeVal(fv); // remove acentos, maiúsculas, espaços, traços
  for (const { key, patterns } of DIA_VISITA_PATTERNS) {
    if (patterns.some(p => norm === p || norm.startsWith(p))) return key;
  }
  return null;
};

// ─── Schema & Template ───────────────────────────────────────────────────────
const IMPORT_SCHEMA = {
  type: "array",
  items: {
    type: "object",
    properties: {
      "codigo_erp": { type: "string" }, "razao_social": { type: "string" },
      "nome_fantasia": { type: "string" }, "canal_fds": { type: "string" },
      "codigo_bw_hnk": { type: "string" }, "uf": { type: "string" },
      "cidade": { type: "string" }, "endereco": { type: "string" },
      "codigo_revenda": { type: "string" }, "latitude": { type: "string" },
      "longitude": { type: "string" }, "matriz_priorizacao": { type: "string" },
      "email_gerente": { type: "string" }, "email_trade": { type: "string" },
      "email_supervisor": { type: "string" }, "email_vendedor": { type: "string" },
      "dia_visita": { type: "string" }, "frequencia_visita": { type: "string" },
      "status": { type: "string" }
    },
    required: ["codigo_erp", "razao_social", "nome_fantasia", "canal_fds", "uf", "cidade", "codigo_revenda", "status"]
  }
};

const generateTemplateCSV = () => {
  const headers = [
    "codigo_erp", "razao_social", "nome_fantasia", "canal_fds", "codigo_bw_hnk",
    "uf", "cidade", "endereco", "codigo_revenda", "latitude", "longitude",
    "matriz_priorizacao", "email_gerente", "email_trade", "email_supervisor",
    "email_vendedor", "dia_visita", "frequencia_visita", "status"
  ].join(',');
  const exampleRow = [
    "ERP001", "Empresa Exemplo LTDA", "PDV Exemplo Centro", "Bar AB", "BW001",
    "SP", "São Paulo", "Rua Exemplo, 123", "REV001", "-23.550520", "-46.633308",
    "A", "gerente@exemplo.com", "trade@exemplo.com", "supervisor@exemplo.com",
    "vendedor@exemplo.com", "segunda", "semanal", "ativo"
  ].join(',');
  const blob = new Blob(["\uFEFF" + headers + "\n" + exampleRow], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "modelo_importacao_clientes.csv";
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
};

const LegendSection = ({ title, label, values }) => (
  <div>
    <div className="flex items-center gap-2 mb-1.5">
      <span className="text-xs font-mono font-semibold bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">{title}</span>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
    <div className="flex flex-wrap gap-1">
      {values.map((v, i) => (
        <span key={i} className="text-xs bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700">{v}</span>
      ))}
    </div>
  </div>
);

// ─── Linha De→Para ───────────────────────────────────────────────────────────
function MappingRow({ fileValue, options, resolvedValue, onChange, placeholder }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 border-b last:border-b-0 bg-white hover:bg-slate-50/50">
      <span
        className="text-xs font-mono bg-orange-50 border border-orange-200 px-2 py-1 rounded text-orange-800 min-w-0 max-w-[38%] truncate flex-shrink-0"
        title={fileValue}
      >
        {fileValue}
      </span>
      <ArrowRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
      <Select value={resolvedValue || ''} onValueChange={onChange}>
        <SelectTrigger className="flex-1 h-8 text-xs min-w-0">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt, i) => (
            <SelectItem key={i} value={opt}>{opt}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {resolvedValue
        ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
        : <AlertCircle className="w-4 h-4 text-orange-400 flex-shrink-0" />
      }
    </div>
  );
}

// ─── Modal principal ─────────────────────────────────────────────────────────
export default function ImportClientsModal({ isOpen, onClose }) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [importResult, setImportResult] = useState(null);
  const [logs, setLogs] = useState([]);

  const [analysisData, setAnalysisData] = useState(null);
  const [selectedToInactivate, setSelectedToInactivate] = useState({});

  // Estado de mapeamento De→Para
  const [autoMappings, setAutoMappings] = useState({});
  const [divergentValues, setDivergentValues] = useState({ canal: [], diaVisita: [], matriz: [] });
  const [resolvedMappings, setResolvedMappings] = useState({});

  const fileInputRef = useRef(null);
  const logsEndRef = useRef(null);
  const { toast } = useToast();

  const [referenceData, setReferenceData] = useState({ canais: [], users: [], revendas: [], matrices: [] });
  const [showLegend, setShowLegend] = useState(false);

  useEffect(() => {
    if (isOpen) {
      Promise.all([
        Canal.filter({ status: 'ativo' }),
        User.list(),
        Revenda.filter({ status: 'ativa' }),
        PrioritizationMatrix.filter({ status: 'ativo' })
      ]).then(([canais, users, revendas, matrices]) => {
        setReferenceData({ canais, users, revendas, matrices });
      }).catch(() => {});
    }
  }, [isOpen]);

  const addLog = (type, message) => {
    setLogs(prev => [...prev, {
      type, message,
      ts: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }]);
  };

  useEffect(() => {
    if (logsEndRef.current) logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f && (f.type === "text/csv" || f.name.endsWith('.xlsx') || f.name.endsWith('.xls'))) {
      setFile(f);
    } else {
      setFile(null);
      toast({ title: "Arquivo Inválido", description: "Selecione um CSV ou Excel.", variant: "destructive" });
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const extractionResult = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url, json_schema: IMPORT_SCHEMA
      });

      if (extractionResult.status !== 'success' || !extractionResult.output) {
        throw new Error(extractionResult.details || "Falha ao extrair dados do arquivo.");
      }

      const clientsFromFile = Array.isArray(extractionResult.output) ? extractionResult.output : [];
      if (clientsFromFile.length === 0) throw new Error("Nenhum cliente encontrado no arquivo.");

      const [allRevendas, allUsers, existingClients] = await Promise.all([
        Revenda.list(),
        User.list(),
        Client.filter({ status: 'ativo' })
      ]);

      // ─── Detecção de valores divergentes ─────────────────────────────────
      const canalNames = referenceData.canais.map(c => c.nome);
      const matrizNames = referenceData.matrices.map(m => m.name);

      const uniqueCanais  = [...new Set(clientsFromFile.map(c => c.canal_fds).filter(Boolean))];
      const uniqueDias    = [...new Set(clientsFromFile.map(c => c.dia_visita).filter(Boolean))];
      const uniqueMatrizes = [...new Set(clientsFromFile.map(c => c.matriz_priorizacao).filter(Boolean))];

      const newAutoMappings = {};
      const newDivergent = { canal: [], diaVisita: [], matriz: [] };

      uniqueCanais.forEach(fv => {
        if (!canalNames.length) { newAutoMappings[fv] = fv; return; }
        const m = findMatchExact(fv, canalNames);
        if (m) newAutoMappings[fv] = m;
        else newDivergent.canal.push(fv);
      });

      uniqueDias.forEach(fv => {
        const m = matchDiaVisita(fv);
        if (m) newAutoMappings[fv] = m;
        else newDivergent.diaVisita.push(fv);
      });

      uniqueMatrizes.forEach(fv => {
        if (!matrizNames.length) { newAutoMappings[fv] = fv; return; }
        const m = findMatchExact(fv, matrizNames);
        if (m) newAutoMappings[fv] = m;
        else newDivergent.matriz.push(fv);
      });

      setAutoMappings(newAutoMappings);
      setDivergentValues(newDivergent);
      setResolvedMappings({});
      // ─────────────────────────────────────────────────────────────────────

      const erpCodesInFile = new Set(clientsFromFile.map(c => String(c.codigo_erp).trim()));
      const missingClients = existingClients.filter(c => !erpCodesInFile.has(String(c.codeERP).trim()));

      const initialSelected = {};
      missingClients.forEach(c => { initialSelected[c.id] = true; });

      setAnalysisData({ clientsFromFile, allRevendas, allUsers, existingClients, missingClients });
      setSelectedToInactivate(initialSelected);
      setStep(2);
    } catch (err) {
      toast({ title: "Erro na Análise", description: err.message, variant: "destructive" });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleImport = async () => {
    if (!analysisData) return;
    setSubmitting(true);
    setProgress(0);
    setLogs([]);

    const { clientsFromFile, allRevendas, allUsers, existingClients } = analysisData;
    const revendaMapByCode = allRevendas.reduce((m, r) => ({ ...m, [r.code]: r }), {});
    const userMapByEmail  = allUsers.reduce((m, u) => ({ ...m, [u.email.toLowerCase()]: u }), {});
    const existingClientsMap = existingClients.reduce((m, c) => ({ ...m, [c.codeERP]: c }), {});

    // Merge: auto-corrigidos + resolvidos manualmente
    const allMappings = { ...autoMappings, ...resolvedMappings };
    const resolveVal = (fv) => fv ? (allMappings[fv] || fv) : null;

    const toInactivate = analysisData.missingClients.filter(c => selectedToInactivate[c.id]);
    const errors = [];
    let createdCount = 0, updatedCount = 0, inactivatedCount = 0;
    const sleep = (ms) => new Promise(res => setTimeout(res, ms));
    const DELAY_MS = 250; // pausa entre cada requisição individual
    const total = clientsFromFile.length + toInactivate.length;

    // 1. Inativar — sequencial com delay
    if (toInactivate.length > 0) {
      setProgressLabel(`Inativando ${toInactivate.length} cliente(s)...`);
      addLog('info', `Inativando ${toInactivate.length} cliente(s)...`);
      for (const c of toInactivate) {
        try {
          await Client.update(c.id, { status: 'inativo' });
          inactivatedCount++;
        } catch (e) {
          const msg = `Erro ao inativar "${c.fantasyName || c.codeERP}": ${e?.message}`;
          errors.push(msg); addLog('error', msg);
        }
        setProgress((inactivatedCount / total) * 100);
        await sleep(DELAY_MS);
      }
      addLog('success', `${inactivatedCount} cliente(s) inativado(s)`);
    }

    // 2. Pré-processar
    const toCreate = [];
    const toUpdate = [];

    for (const item of clientsFromFile) {
      const label = item.nome_fantasia || item.codigo_erp || 'Desconhecido';
      try {
        const missingFields = IMPORT_SCHEMA.items.required.filter(f => !item[f]);
        if (missingFields.length > 0) throw new Error(`Campos ausentes: ${missingFields.join(', ')}`);

        const revenda = revendaMapByCode[item.codigo_revenda];
        if (!revenda) throw new Error(`Revenda '${item.codigo_revenda}' não encontrada.`);

        const findUser = (email) => email ? userMapByEmail[email.toLowerCase()] : null;
        const clientData = {
          codeERP: item.codigo_erp, companyName: item.razao_social, fantasyName: item.nome_fantasia,
          channel: resolveVal(item.canal_fds),
          codeBWHNK: item.codigo_bw_hnk || null, state: item.uf,
          city: item.cidade, address: item.endereco || null, revendaId: revenda.id,
          resaleName: revenda.name, resaleCode: revenda.code,
          latitude: item.latitude ? parseFloat(item.latitude) : null,
          longitude: item.longitude ? parseFloat(item.longitude) : null,
          prioritizationMatrix: resolveVal(item.matriz_priorizacao),
          managerUserId: findUser(item.email_gerente)?.id || null,
          managerName: findUser(item.email_gerente)?.full_name || null,
          tradeUserId: findUser(item.email_trade)?.id || null,
          tradeName: findUser(item.email_trade)?.full_name || null,
          supervisorUserId: findUser(item.email_supervisor)?.id || null,
          supervisorName: findUser(item.email_supervisor)?.full_name || null,
          salespersonUserId: findUser(item.email_vendedor)?.id || null,
          salespersonName: findUser(item.email_vendedor)?.full_name || null,
          diaVisita: resolveVal(item.dia_visita),
          frequenciaVisita: item.frequencia_visita || null,
          status: item.status?.toLowerCase() || 'ativo',
        };

        if (existingClientsMap[item.codigo_erp]) {
          toUpdate.push({ id: existingClientsMap[item.codigo_erp].id, data: clientData, label });
        } else {
          toCreate.push({ data: clientData, label });
        }
      } catch (err) {
        const msg = `"${label}": ${err.message}`;
        errors.push(msg); addLog('error', msg);
      }
    }

    // 3. Criar — sequencial com delay
    if (toCreate.length > 0) {
      setProgressLabel(`Criando ${toCreate.length} novo(s) cliente(s)...`);
      addLog('info', `Criando ${toCreate.length} novo(s) cliente(s)...`);
      for (const item of toCreate) {
        try {
          await Client.create(item.data);
          createdCount++;
        } catch (e) {
          const msg = `"${item.label}": ${e?.message}`;
          errors.push(msg); addLog('error', msg);
        }
        setProgress(((inactivatedCount + createdCount) / total) * 100);
        await sleep(DELAY_MS);
      }
      addLog('success', `${createdCount} cliente(s) criado(s)`);
    }

    // 4. Atualizar — sequencial com delay
    if (toUpdate.length > 0) {
      setProgressLabel(`Atualizando ${toUpdate.length} cliente(s)...`);
      addLog('info', `Atualizando ${toUpdate.length} cliente(s)...`);
      for (const item of toUpdate) {
        try {
          await Client.update(item.id, item.data);
          updatedCount++;
        } catch (e) {
          const msg = `"${item.label}": ${e?.message}`;
          errors.push(msg); addLog('error', msg);
        }
        setProgress(((inactivatedCount + createdCount + updatedCount) / total) * 100);
        await sleep(DELAY_MS);
      }
      addLog('success', `${updatedCount} cliente(s) atualizado(s)`);
    }

    setProgressLabel('');
    setImportResult({ createdCount, updatedCount, inactivatedCount, errorCount: errors.length, errors });
    setStep(3);
    setSubmitting(false);

    if (errors.length === 0) {
      toast({ title: "Importação Concluída!", description: `${createdCount} criados, ${updatedCount} atualizados, ${inactivatedCount} inativados.` });
      setTimeout(() => onClose(true), 1800);
    }
  };

  const resetModal = () => {
    setStep(1); setFile(null); setAnalyzing(false); setSubmitting(false);
    setProgress(0); setProgressLabel(''); setImportResult(null);
    setAnalysisData(null); setSelectedToInactivate({}); setLogs([]);
    setAutoMappings({}); setDivergentValues({ canal: [], diaVisita: [], matriz: [] });
    setResolvedMappings({});
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  useEffect(() => { if (!isOpen) resetModal(); }, [isOpen]);

  const toggleAll = (val) => {
    const next = {};
    (analysisData?.missingClients || []).forEach(c => { next[c.id] = val; });
    setSelectedToInactivate(next);
  };

  const selectedCount = Object.values(selectedToInactivate).filter(Boolean).length;

  // Computed: mapeamento
  const allDivergentList = [...divergentValues.canal, ...divergentValues.diaVisita, ...divergentValues.matriz];
  const hasDivergent = allDivergentList.length > 0;
  const resolvedCount = allDivergentList.filter(fv => !!resolvedMappings[fv]).length;
  const allMappingsResolved = !hasDivergent || resolvedCount >= allDivergentList.length;
  const autoMatchedCount = Object.keys(autoMappings).length;

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && !analyzing && onClose(false)}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-slate-800">Importar Pontos de Venda</DialogTitle>
          <DialogDescription className="flex items-center gap-2 text-xs">
            <span className={`px-2 py-0.5 rounded-full ${step >= 1 ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-500'}`}>1 Arquivo</span>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className={`px-2 py-0.5 rounded-full ${step >= 2 ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-500'}`}>2 Revisar</span>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className={`px-2 py-0.5 rounded-full ${step >= 3 ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-500'}`}>3 Resultado</span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden py-4">

          {/* ── STEP 1 ── */}
          {step === 1 && (
            <div className="space-y-5">
              <Button variant="outline" onClick={generateTemplateCSV} className="w-full border-purple-300 text-purple-700 hover:bg-purple-50">
                <Download className="w-4 h-4 mr-2" /> Baixar Modelo CSV
              </Button>
              <hr />
              <div>
                <Label htmlFor="csv-file" className="text-sm font-medium text-slate-700 block mb-1.5">
                  Selecione o Arquivo (CSV/Excel)
                </Label>
                <Input
                  id="csv-file" type="file" ref={fileInputRef}
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  onChange={handleFileChange}
                  className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-purple-100 file:text-purple-700 hover:file:bg-purple-200 cursor-pointer"
                />
              </div>
              {file && (
                <p className="text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-lg">
                  📄 <strong>{file.name}</strong> selecionado. Clique em "Analisar" para verificar os dados.
                </p>
              )}

              {/* Guia de Referência */}
              {referenceData.canais.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowLegend(p => !p)}
                    className="w-full flex items-center justify-between text-sm font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-lg px-3 py-2 hover:bg-purple-100 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Guia de Referência dos Campos
                    </span>
                    {showLegend ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                  {showLegend && (
                    <div className="mt-2 border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                      <ScrollArea className="max-h-72">
                        <div className="p-3 space-y-3">
                          <LegendSection title="canal_fds" label="valores disponíveis" values={referenceData.canais.map(c => c.nome)} />
                          <LegendSection title="codigo_revenda" label="código — nome" values={referenceData.revendas.map(r => `${r.code} — ${r.name}`)} />
                          <LegendSection title="dia_visita" label="valores aceitos" values={DIA_VISITA_ENUM} />
                          <LegendSection title="frequencia_visita" label="valores aceitos" values={['semanal', 'quinzenal', 'mensal', 'bipasse']} />
                          <LegendSection title="status" label="valores aceitos" values={['ativo', 'inativo', 'prospeccao']} />
                          {referenceData.matrices.length > 0 && (
                            <LegendSection title="matriz_priorizacao" label="valores disponíveis" values={referenceData.matrices.map(m => m.name)} />
                          )}
                          {[
                            { role: 'Vendedor', field: 'email_vendedor' },
                            { role: 'Supervisor', field: 'email_supervisor' },
                            { role: 'Gerente', field: 'email_gerente' },
                            { role: 'Trade Marketing', field: 'email_trade' },
                          ].map(({ role, field }) => {
                            const usersOfRole = referenceData.users.filter(u => u.tipo_usuario === role);
                            if (!usersOfRole.length) return null;
                            return <LegendSection key={field} title={field} label={`${role}s cadastrados`} values={usersOfRole.map(u => u.email)} />;
                          })}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </div>
              )}

              {analyzing && (
                <div className="space-y-2">
                  <p className="text-sm text-center text-slate-600">Analisando arquivo e clientes existentes...</p>
                  <Progress value={null} className="w-full animate-pulse" />
                </div>
              )}
            </div>
          )}

          {/* ── STEP 2: Mapeamento + Clientes Ausentes ── */}
          {step === 2 && analysisData && (
            <ScrollArea className="h-full">
              <div className="flex flex-col gap-4 pb-2 pr-1">

                {/* Resumo */}
                <div className={`grid gap-2 text-center ${hasDivergent ? 'grid-cols-4' : 'grid-cols-3'}`}>
                  <div className="bg-blue-50 rounded-lg p-2">
                    <p className="text-lg font-bold text-blue-700">{analysisData.clientsFromFile.length}</p>
                    <p className="text-xs text-blue-500">no arquivo</p>
                  </div>
                  {hasDivergent && (
                    <div className={`rounded-lg p-2 border ${allMappingsResolved ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
                      <p className={`text-lg font-bold ${allMappingsResolved ? 'text-green-700' : 'text-orange-700'}`}>
                        {allDivergentList.length - resolvedCount}
                      </p>
                      <p className={`text-xs ${allMappingsResolved ? 'text-green-500' : 'text-orange-500'}`}>divergentes</p>
                    </div>
                  )}
                  <div className="bg-amber-50 rounded-lg p-2">
                    <p className="text-lg font-bold text-amber-700">{analysisData.missingClients.length}</p>
                    <p className="text-xs text-amber-500">ausentes</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-2">
                    <p className="text-lg font-bold text-green-700">{selectedCount}</p>
                    <p className="text-xs text-green-500">para inativar</p>
                  </div>
                </div>

                {/* ── Seção: Mapeamento De→Para ── */}
                {hasDivergent && (
                  <div className="border border-orange-200 rounded-xl overflow-hidden shadow-sm">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-orange-50 to-amber-50 px-4 py-3 border-b border-orange-200 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Shuffle className="w-4 h-4 text-orange-600" />
                        <span className="text-sm font-semibold text-orange-800">Mapeamento De → Para</span>
                        <Badge className={`text-xs border ${allMappingsResolved
                          ? 'bg-green-100 text-green-700 border-green-200'
                          : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                          {resolvedCount}/{allDivergentList.length} resolvido(s)
                        </Badge>
                      </div>
                      {autoMatchedCount > 0 && (
                        <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {autoMatchedCount} auto-corrigido(s)
                        </span>
                      )}
                    </div>
                    <div className="bg-orange-50/40 px-4 py-2 border-b border-orange-100">
                      <p className="text-xs text-orange-700">
                        Os valores abaixo <strong>não foram identificados</strong> nos parâmetros cadastrados.
                        Selecione o valor correto para cada um antes de importar.
                        Acentos, traços e espaços são ignorados automaticamente na detecção.
                      </p>
                    </div>

                    {/* Canal */}
                    {divergentValues.canal.length > 0 && (
                      <div>
                        <div className="bg-slate-50 px-4 py-1.5 border-y border-slate-200">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Canal (canal_fds)</span>
                        </div>
                        {divergentValues.canal.map(fv => (
                          <MappingRow
                            key={fv}
                            fileValue={fv}
                            options={referenceData.canais.map(c => c.nome)}
                            resolvedValue={resolvedMappings[fv]}
                            onChange={v => setResolvedMappings(p => ({ ...p, [fv]: v }))}
                            placeholder="Selecione o canal correto..."
                          />
                        ))}
                      </div>
                    )}

                    {/* Dia de Visita */}
                    {divergentValues.diaVisita.length > 0 && (
                      <div>
                        <div className="bg-slate-50 px-4 py-1.5 border-y border-slate-200">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Dia de Visita (dia_visita)</span>
                        </div>
                        {divergentValues.diaVisita.map(fv => (
                          <MappingRow
                            key={fv}
                            fileValue={fv}
                            options={DIA_VISITA_ENUM}
                            resolvedValue={resolvedMappings[fv]}
                            onChange={v => setResolvedMappings(p => ({ ...p, [fv]: v }))}
                            placeholder="Selecione o dia correto..."
                          />
                        ))}
                      </div>
                    )}

                    {/* Matriz de Priorização */}
                    {divergentValues.matriz.length > 0 && referenceData.matrices.length > 0 && (
                      <div>
                        <div className="bg-slate-50 px-4 py-1.5 border-y border-slate-200">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Matriz de Priorização (matriz_priorizacao)</span>
                        </div>
                        {divergentValues.matriz.map(fv => (
                          <MappingRow
                            key={fv}
                            fileValue={fv}
                            options={referenceData.matrices.map(m => m.name)}
                            resolvedValue={resolvedMappings[fv]}
                            onChange={v => setResolvedMappings(p => ({ ...p, [fv]: v }))}
                            placeholder="Selecione a matriz correta..."
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ── Seção: Clientes Ausentes ── */}
                {analysisData.missingClients.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center gap-2 bg-green-50 rounded-lg border border-green-200">
                    <CheckCircle className="w-8 h-8 text-green-500" />
                    <p className="text-sm font-medium text-green-700">Todos os clientes ativos estão no arquivo!</p>
                    <p className="text-xs text-green-500">Nenhum cliente será inativado.</p>
                  </div>
                ) : (
                  <div className="border rounded-xl overflow-hidden">
                    <div className="bg-amber-50 px-4 py-3 border-b flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <UserX className="w-4 h-4 text-amber-600" />
                        <span className="text-sm font-medium text-slate-700">
                          Clientes ativos <strong>não encontrados</strong> no arquivo
                        </span>
                      </div>
                      <div className="flex gap-2 text-xs">
                        <button onClick={() => toggleAll(true)} className="text-purple-600 underline">Todos</button>
                        <button onClick={() => toggleAll(false)} className="text-slate-400 underline">Nenhum</button>
                      </div>
                    </div>
                    <div className="bg-amber-50/30 px-4 py-2 border-b border-amber-100">
                      <p className="text-xs text-amber-700 flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                        Clientes inativados não aparecerão no Mapa de Rotas nem nos formulários de avaliação.
                      </p>
                    </div>
                    <div className="divide-y max-h-64 overflow-y-auto">
                      {analysisData.missingClients.map(client => (
                        <label key={client.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                          <Checkbox
                            checked={!!selectedToInactivate[client.id]}
                            onCheckedChange={(v) => setSelectedToInactivate(p => ({ ...p, [client.id]: !!v }))}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-700 truncate">{client.fantasyName || client.companyName}</p>
                            <p className="text-xs text-slate-400 truncate">{client.codeERP} · {client.city}/{client.state} · {client.resaleName}</p>
                          </div>
                          {selectedToInactivate[client.id] && (
                            <Badge variant="outline" className="text-xs text-amber-600 border-amber-300 flex-shrink-0">Inativar</Badge>
                          )}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}

          {/* Barra de progresso + log em tempo real */}
          {submitting && (
            <div className="flex flex-col gap-3 h-full">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="truncate max-w-[70%]">{progressLabel || 'Processando...'}</span>
                  <span className="font-medium text-purple-700">{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="w-full h-2" />
                <p className="text-[11px] text-slate-400 text-center">Não feche esta janela.</p>
              </div>
              <div className="flex-1 border rounded-lg bg-slate-950 overflow-hidden flex flex-col min-h-0">
                <div className="px-3 py-1.5 border-b border-slate-800 flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <p className="text-xs text-slate-400 font-mono">Log de importação</p>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-3 space-y-0.5 font-mono text-xs">
                    {logs.map((log, i) => (
                      <p key={i} className={log.type === 'error' ? 'text-red-400' : log.type === 'success' ? 'text-green-400' : 'text-slate-400'}>
                        <span className="text-slate-600">[{log.ts}]</span>{' '}
                        {log.type === 'error' ? '✗' : log.type === 'success' ? '✓' : '→'} {log.message}
                      </p>
                    ))}
                    <div ref={logsEndRef} />
                  </div>
                </ScrollArea>
              </div>
            </div>
          )}

          {/* ── STEP 3: Resultado ── */}
          {step === 3 && importResult && !submitting && (
            <div className="flex flex-col gap-3 h-full">
              <div className={`p-4 rounded-lg ${importResult.errorCount > 0 ? 'bg-amber-50 border border-amber-200' : 'bg-green-50 border border-green-200'}`}>
                <div className="flex items-center gap-2 mb-3">
                  {importResult.errorCount > 0
                    ? <AlertTriangle className="h-5 w-5 text-amber-600" />
                    : <CheckCircle className="h-5 w-5 text-green-600" />}
                  <p className={`text-sm font-medium ${importResult.errorCount > 0 ? 'text-amber-700' : 'text-green-700'}`}>
                    Importação concluída
                  </p>
                </div>
                <div className="text-sm space-y-1.5">
                  <p>✅ <strong>{importResult.createdCount}</strong> novos clientes criados</p>
                  <p>🔄 <strong>{importResult.updatedCount}</strong> clientes atualizados</p>
                  <p>⛔ <strong>{importResult.inactivatedCount}</strong> clientes inativados</p>
                  {importResult.errorCount > 0 && <p>❌ <strong>{importResult.errorCount}</strong> erros</p>}
                </div>
              </div>
              {logs.length > 0 && (
                <div className="flex-1 border rounded-lg bg-slate-950 overflow-hidden flex flex-col min-h-0">
                  <p className="px-3 py-1.5 text-xs text-slate-400 font-mono border-b border-slate-800">Log completo</p>
                  <ScrollArea className="flex-1">
                    <div className="p-3 space-y-0.5 font-mono text-xs">
                      {logs.map((log, i) => (
                        <p key={i} className={log.type === 'error' ? 'text-red-400' : log.type === 'success' ? 'text-green-400' : 'text-slate-400'}>
                          <span className="text-slate-600">[{log.ts}]</span>{' '}
                          {log.type === 'error' ? '✗' : log.type === 'success' ? '✓' : '→'} {log.message}
                        </p>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="bg-slate-50 px-4 py-3 border-t">
          <Button variant="outline" onClick={() => !submitting && !analyzing && onClose(false)} disabled={submitting || analyzing}>
            Cancelar
          </Button>

          {step === 1 && (
            <Button onClick={handleAnalyze} disabled={!file || analyzing} className="bg-purple-600 hover:bg-purple-700 text-white">
              {analyzing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileUp className="w-4 h-4 mr-2" />}
              {analyzing ? 'Analisando...' : 'Analisar Arquivo'}
            </Button>
          )}

          {step === 2 && (
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={() => setStep(1)} disabled={submitting}>Voltar</Button>
              {hasDivergent && !allMappingsResolved && (
                <span className="text-xs text-orange-600 font-medium">
                  {allDivergentList.length - resolvedCount} mapeamento(s) pendente(s)
                </span>
              )}
              <Button
                onClick={handleImport}
                disabled={submitting || !allMappingsResolved}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileUp className="w-4 h-4 mr-2" />}
                {submitting ? 'Importando...' : `Confirmar Importação${selectedCount > 0 ? ` (+ ${selectedCount} inativar)` : ''}`}
              </Button>
            </div>
          )}

          {step === 3 && (
            <Button onClick={() => onClose(true)} className="bg-purple-600 hover:bg-purple-700 text-white">
              Fechar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}