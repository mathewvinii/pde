import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { Criteria } from "@/entities/Criteria";
import { FotografiaSucesso } from "@/entities/FotografiaSucesso";
import { Canal } from "@/entities/Canal";
import {
  Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Loader2,
  Download, RefreshCw, MapPin, X, ChevronRight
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

export default function ImportarCriteriosExcelModal({ isOpen, onClose, canais, onImportSuccess }) {
  const [step, setStep] = useState(1); // 1: upload, 2: preview+estados, 3: importando, 4: resultado
  const [file, setFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [parseError, setParseError] = useState(null);
  const [selectedEstados, setSelectedEstados] = useState([]);
  const [selectedCanalId, setSelectedCanalId] = useState('');
  const [importResults, setImportResults] = useState(null);
  const [importing, setImporting] = useState(false);
  const [parsing, setParsing] = useState(false);
  const fileInputRef = useRef(null);
  const { toast } = useToast();

  const reset = () => {
    setStep(1);
    setFile(null);
    setParsedRows([]);
    setParseError(null);
    setSelectedEstados([]);
    setSelectedCanalId('');
    setImportResults(null);
    setImporting(false);
    setParsing(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const downloadTemplate = () => {
    const header = "pilar\ttitulo\tdescricao\tpontuacao\tfoto_obrigatoria";
    const rows = [
      "PRESENÇA\tPresença de SKUs Obrigatórios\tVerificar se os SKUs mínimos estão presentes\t10\tSIM",
      "POSICIONAMENTO\tPosicionamento no Ponto de Venda\tProdutos na altura dos olhos\t8\tSIM",
      "VISIBILIDADE\tMaterial de PDV Afixado\tVerificar adesivos e displays\t7\tNÃO",
      "PREÇO\tEtiquetas de Preço Visíveis\tTodas as etiquetas visíveis e corretas\t5\tNÃO"
    ];
    const content = [header, ...rows].join('\n');
    const blob = new Blob(["\uFEFF" + content], { type: 'text/tab-separated-values;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_criterios_fds.tsv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const parseExcelFile = async (f) => {
    setParsing(true);
    setParseError(null);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: f });
      const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: {
          type: "object",
          properties: {
            criterios: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  pilar: { type: "string" },
                  titulo: { type: "string" },
                  descricao: { type: "string" },
                  pontuacao: { type: "number" },
                  foto_obrigatoria: { type: "string" }
                }
              }
            }
          }
        }
      });

      let rows = [];
      if (result?.status === 'success') {
        rows = result.output?.criterios || (Array.isArray(result.output) ? result.output : []);
      }

      if (!rows.length) throw new Error("Nenhum dado encontrado na planilha.");

      // Normalizar e validar
      const normalized = rows.map((row, i) => {
        const pilarRaw = (row.pilar || row.Pilar || '').toString().toUpperCase().trim();
        const pilar = PILARES.find(p => pilarRaw.includes(p.split(' ')[0])) || pilarRaw;
        const titulo = (row.titulo || row.Titulo || row.title || row.Title || '').toString().trim();
        const descricao = (row.descricao || row.Descricao || row.description || '').toString().trim();
        const pontuacao = parseInt(row.pontuacao || row.Pontuacao || row.weight || row.pontos || 5) || 5;
        const fotoRaw = (row.foto_obrigatoria || row.foto || row.imageRequired || '').toString().toUpperCase();
        const fotoObrigatoria = fotoRaw === 'SIM' || fotoRaw === 'TRUE' || fotoRaw === '1' || fotoRaw === 'YES';

        return {
          _index: i,
          pilar,
          titulo,
          descricao,
          pontuacao,
          fotoObrigatoria,
          valid: PILARES.includes(pilar) && titulo.length > 0 && pontuacao > 0
        };
      });

      setParsedRows(normalized);
      setStep(2);
    } catch (err) {
      setParseError(err.message || "Erro ao processar o arquivo.");
    } finally {
      setParsing(false);
    }
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    parseExcelFile(f);
  };

  const toggleEstado = (estado) => {
    setSelectedEstados(prev =>
      prev.includes(estado) ? prev.filter(e => e !== estado) : [...prev, estado]
    );
  };

  const toggleAllEstados = () => {
    setSelectedEstados(prev => prev.length === ESTADOS_BRASILEIROS.length ? [] : [...ESTADOS_BRASILEIROS]);
  };

  const validRows = parsedRows.filter(r => r.valid);
  const invalidRows = parsedRows.filter(r => !r.valid);

  const handleImport = async () => {
    if (!selectedCanalId) {
      toast({ title: "Selecione um canal", variant: "destructive" });
      return;
    }
    if (selectedEstados.length === 0) {
      toast({ title: "Selecione ao menos um estado", variant: "destructive" });
      return;
    }
    if (validRows.length === 0) {
      toast({ title: "Nenhum critério válido para importar", variant: "destructive" });
      return;
    }

    setImporting(true);
    setStep(3);

    const canal = canais.find(c => c.id === selectedCanalId);
    let created = 0, errors = 0, fdsCreated = 0;
    const detalhes = [];

    try {
      // Para cada estado selecionado
      for (const estado of selectedEstados) {
        // Verificar se já existe FDS para esse canal+estado
        let fdsId;
        try {
          const existentes = await FotografiaSucesso.filter({ canalId: selectedCanalId, estado });
          if (existentes.length > 0) {
            fdsId = existentes[0].id;
            detalhes.push({ estado, acao: 'usou FDS existente', fdsId });
          } else {
            // Criar novo FDS
            const novoFds = await FotografiaSucesso.create({
              canalId: selectedCanalId,
              canalNome: canal?.nome || '',
              estado,
              descricaoGeral: `FDS ${canal?.nome || ''} - ${estado} (Importado)`,
              status: 'ativo'
            });
            fdsId = novoFds.id;
            fdsCreated++;
            detalhes.push({ estado, acao: 'criou novo FDS', fdsId });
          }

          // Criar critérios para esse FDS
          for (let i = 0; i < validRows.length; i++) {
            const row = validRows[i];
            await Criteria.create({
              fotografiaSucessoId: fdsId,
              title: row.titulo,
              description: row.descricao,
              pillar: row.pilar,
              weight: row.pontuacao,
              imageRequired: row.fotoObrigatoria,
              order: i
            });
            created++;
          }
        } catch (e) {
          errors++;
          detalhes.push({ estado, acao: 'erro', erro: e.message });
        }
      }

      setImportResults({ created, errors, fdsCreated, detalhes, estados: selectedEstados });
      setStep(4);
      if (onImportSuccess) onImportSuccess();
    } catch (e) {
      toast({ title: "Erro na importação", description: e.message, variant: "destructive" });
      setStep(2);
    } finally {
      setImporting(false);
    }
  };

  const rowsByPilar = PILARES.reduce((acc, p) => {
    acc[p] = validRows.filter(r => r.pilar === p);
    return acc;
  }, {});

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()} modal>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 border-b bg-gradient-to-r from-purple-50 to-indigo-50">
          <DialogTitle className="flex items-center gap-2 text-xl text-purple-800">
            <FileSpreadsheet className="w-6 h-6" />
            Importar Critérios via Planilha
          </DialogTitle>
          <p className="text-sm text-slate-500 mt-1">
            Importe critérios de uma planilha Excel/CSV e aplique a múltiplos estados automaticamente.
          </p>
          {/* Steps */}
          <div className="flex items-center gap-2 mt-3">
            {['Upload', 'Configurar', 'Importando', 'Resultado'].map((s, i) => (
              <React.Fragment key={s}>
                <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${step === i+1 ? 'bg-purple-600 text-white' : step > i+1 ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400'}`}>
                  {step > i+1 ? <CheckCircle2 className="w-3 h-3" /> : <span>{i+1}</span>}
                  {s}
                </div>
                {i < 3 && <ChevronRight className="w-3 h-3 text-slate-300" />}
              </React.Fragment>
            ))}
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 px-6 py-4">

          {/* STEP 1: Upload */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
                  <Download className="w-4 h-4" /> Modelo de Planilha
                </h3>
                <p className="text-sm text-blue-700 mb-3">
                  Baixe o modelo com as colunas corretas: <strong>pilar, titulo, descricao, pontuacao, foto_obrigatoria</strong>
                </p>
                <Button variant="outline" size="sm" onClick={downloadTemplate} className="border-blue-400 text-blue-700 hover:bg-blue-100">
                  <Download className="w-4 h-4 mr-2" /> Baixar Modelo (.tsv / Excel)
                </Button>
              </div>

              <div
                className="border-2 border-dashed border-purple-300 rounded-xl p-10 text-center hover:border-purple-500 hover:bg-purple-50 transition-all cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv,.tsv" className="hidden" onChange={handleFileChange} />
                {parsing ? (
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                    <p className="text-purple-700 font-medium">Processando planilha...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <Upload className="w-10 h-10 text-purple-400" />
                    <p className="text-slate-700 font-medium">Clique para selecionar a planilha</p>
                    <p className="text-slate-400 text-sm">Formatos aceitos: .xlsx, .xls, .csv, .tsv</p>
                  </div>
                )}
              </div>

              {parseError && (
                <Alert variant="destructive">
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>{parseError}</AlertDescription>
                </Alert>
              )}

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <h3 className="font-semibold text-amber-800 mb-2 text-sm">Pilares válidos:</h3>
                <div className="flex gap-2 flex-wrap">
                  {PILARES.map(p => <Badge key={p} className={PILAR_COLORS[p]}>{p}</Badge>)}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Preview + Config */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Resumo do arquivo */}
              <div className="flex items-center gap-4 bg-green-50 border border-green-200 rounded-lg p-4">
                <CheckCircle2 className="w-8 h-8 text-green-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-green-800">{file?.name}</p>
                  <p className="text-sm text-green-700">
                    <strong>{validRows.length}</strong> critérios válidos
                    {invalidRows.length > 0 && <span className="text-amber-600 ml-2">· {invalidRows.length} inválidos</span>}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={reset} className="ml-auto text-slate-500">
                  <RefreshCw className="w-4 h-4 mr-1" /> Trocar arquivo
                </Button>
              </div>

              {invalidRows.length > 0 && (
                <Alert variant="destructive" className="border-amber-300 bg-amber-50">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <AlertDescription className="text-amber-700">
                    {invalidRows.length} linha(s) com dados inválidos serão ignoradas (pilar não reconhecido ou título vazio).
                  </AlertDescription>
                </Alert>
              )}

              {/* Preview dos critérios por pilar */}
              <div>
                <h3 className="font-semibold text-slate-700 mb-2">Preview dos Critérios</h3>
                <Tabs defaultValue={PILARES[0]}>
                  <TabsList className="w-full">
                    {PILARES.map(p => (
                      <TabsTrigger key={p} value={p} className="flex-1 text-xs">
                        {p} <Badge className={`ml-1 ${PILAR_COLORS[p]}`}>{rowsByPilar[p].length}</Badge>
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  {PILARES.map(p => (
                    <TabsContent key={p} value={p}>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {rowsByPilar[p].length === 0 ? (
                          <p className="text-slate-400 text-sm text-center py-4">Nenhum critério para este pilar</p>
                        ) : rowsByPilar[p].map((row, i) => (
                          <div key={i} className="flex items-center justify-between p-2 bg-white border rounded-lg text-sm">
                            <span className="font-medium text-slate-700 truncate flex-1">{row.titulo}</span>
                            <Badge className="ml-2 bg-purple-100 text-purple-700 flex-shrink-0">{row.pontuacao}pt</Badge>
                            {row.fotoObrigatoria && <Badge variant="outline" className="ml-1 text-xs flex-shrink-0">📷</Badge>}
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              </div>

              {/* Seleção de Canal */}
              <div>
                <h3 className="font-semibold text-slate-700 mb-2">Canal de Destino <span className="text-red-500">*</span></h3>
                <div className="grid grid-cols-2 gap-2">
                  {canais.map(c => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCanalId(c.id)}
                      className={`p-3 rounded-lg border-2 text-left text-sm transition-all ${selectedCanalId === c.id ? 'border-purple-500 bg-purple-50 text-purple-800 font-semibold' : 'border-slate-200 hover:border-purple-300 text-slate-700'}`}
                    >
                      {c.nome}
                    </button>
                  ))}
                </div>
              </div>

              {/* Seleção de Estados */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-purple-600" />
                    Estados de Destino <span className="text-red-500">*</span>
                    <Badge className="bg-purple-100 text-purple-700">{selectedEstados.length} selecionados</Badge>
                  </h3>
                  <Button variant="ghost" size="sm" onClick={toggleAllEstados} className="text-purple-600 text-xs">
                    {selectedEstados.length === ESTADOS_BRASILEIROS.length ? 'Desmarcar todos' : 'Selecionar todos'}
                  </Button>
                </div>
                <div className="grid grid-cols-5 gap-1.5 p-3 bg-slate-50 rounded-lg border">
                  {ESTADOS_BRASILEIROS.map(est => (
                    <button
                      key={est}
                      onClick={() => toggleEstado(est)}
                      className={`p-1.5 rounded text-xs font-medium transition-all ${selectedEstados.includes(est) ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-purple-400'}`}
                    >
                      {est}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-3 border text-sm text-slate-600">
                <strong>Resumo da importação:</strong> {validRows.length} critérios × {selectedEstados.length} estado(s) = <strong className="text-purple-700">{validRows.length * selectedEstados.length} critérios</strong> serão criados.
                {selectedCanalId && selectedEstados.length > 0 && (
                  <span className="block mt-1 text-xs text-slate-500">
                    FDS inexistentes serão criados automaticamente. Critérios serão adicionados aos FDS existentes.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: Importando */}
          {step === 3 && (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <Loader2 className="w-16 h-16 text-purple-600 animate-spin" />
              <h3 className="text-xl font-semibold text-slate-700">Importando critérios...</h3>
              <p className="text-slate-500 text-sm">Aguarde enquanto criamos os programas FDS e critérios para cada estado selecionado.</p>
            </div>
          )}

          {/* STEP 4: Resultado */}
          {step === 4 && importResults && (
            <div className="space-y-4">
              <div className={`rounded-xl p-6 text-center ${importResults.errors === 0 ? 'bg-green-50 border-2 border-green-200' : 'bg-amber-50 border-2 border-amber-200'}`}>
                <CheckCircle2 className={`w-12 h-12 mx-auto mb-3 ${importResults.errors === 0 ? 'text-green-600' : 'text-amber-600'}`} />
                <h3 className="text-xl font-bold text-slate-800 mb-1">Importação Concluída!</h3>
                <div className="flex justify-center gap-6 mt-3">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-700">{importResults.created}</p>
                    <p className="text-xs text-slate-500">critérios criados</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-700">{importResults.fdsCreated}</p>
                    <p className="text-xs text-slate-500">FDS criados</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-700">{importResults.estados.length}</p>
                    <p className="text-xs text-slate-500">estados</p>
                  </div>
                  {importResults.errors > 0 && (
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-700">{importResults.errors}</p>
                      <p className="text-xs text-slate-500">erros</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-slate-700 mb-2 text-sm">Detalhes por estado:</h4>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {importResults.detalhes.map((d, i) => (
                    <div key={i} className={`flex items-center justify-between p-2 rounded text-sm ${d.acao === 'erro' ? 'bg-red-50 text-red-700' : 'bg-slate-50 text-slate-700'}`}>
                      <Badge className="bg-blue-100 text-blue-700 w-10 justify-center">{d.estado}</Badge>
                      <span className="flex-1 ml-3 text-xs">
                        {d.acao === 'criou novo FDS' && '✅ FDS criado + critérios importados'}
                        {d.acao === 'usou FDS existente' && '🔄 FDS existente + critérios adicionados'}
                        {d.acao === 'erro' && `❌ Erro: ${d.erro}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="p-4 border-t bg-slate-50 flex justify-between">
          <Button variant="outline" onClick={handleClose}>
            {step === 4 ? 'Fechar' : <><X className="w-4 h-4 mr-1" /> Cancelar</>}
          </Button>
          <div className="flex gap-2">
            {step === 2 && (
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white"
                onClick={handleImport}
                disabled={!selectedCanalId || selectedEstados.length === 0 || validRows.length === 0}
              >
                <Upload className="w-4 h-4 mr-2" />
                Importar {validRows.length} critérios para {selectedEstados.length} estado(s)
              </Button>
            )}
            {step === 4 && (
              <Button variant="outline" onClick={reset} className="border-purple-400 text-purple-700 hover:bg-purple-50">
                <RefreshCw className="w-4 h-4 mr-1" /> Nova importação
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}