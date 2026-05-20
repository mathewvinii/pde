import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Loader2, FileUp, FileDown, AlertTriangle, Download, Check } from 'lucide-react';
import { Criteria } from '@/entities/Criteria';
import { FotografiaSucesso } from '@/entities/FotografiaSucesso';
import { UploadFile, ExtractDataFromUploadedFile } from '@/integrations/Core';
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { motion } from 'framer-motion';

const IMPORT_SCHEMA = {
  "type": "object",
  "properties": {
    "criteria": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "Título": { "type": "string" },
          "Descrição": { "type": "string" },
          "Pilar": { "type": "string" },
          "Pontuação": { "type": "number" },
          "Foto Obrigatória": { "type": "boolean" },
          "Ordem": { "type": "number" }
        }
      }
    }
  }
};

export default function ImportExportFDSModal({ isOpen, onClose, programas }) {
  const [activeTab, setActiveTab] = useState('import');
  const [selectedPrograma, setSelectedPrograma] = useState('');
  const [targetPrograma, setTargetPrograma] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const { toast } = useToast();

  // Reset quando o modal é aberto
  useEffect(() => {
    if (isOpen) {
      setActiveTab('import');
      setSelectedPrograma('');
      setTargetPrograma('');
      setFile(null);
      setResult(null);
      setError(null);
    }
  }, [isOpen]);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile && (selectedFile.type === "text/csv" || selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls'))) {
      setFile(selectedFile);
      setResult(null);
      setError(null);
    } else {
      setFile(null);
      toast({ title: "Arquivo Inválido", description: "Por favor, selecione um arquivo CSV ou Excel.", variant: "destructive" });
    }
  };

  const generateTemplateCSV = () => {
    const header = "Título,Descrição,Pilar,Pontuação,Foto Obrigatória,Ordem";
    const sampleRows = [
      "SKU Obrigatório 1,Verificar se o SKU X está presente,PRESENÇA,10,TRUE,1",
      "Posicionamento na Gôndola,Posicionar produtos no meio da gôndola,POSICIONAMENTO,15,TRUE,1",
      "Visibilidade na Entrada,Produtos visíveis logo na entrada,VISIBILIDADE,20,TRUE,1",
      "Preço Tabelado,Verificar se o preço está conforme tabela,PREÇO,10,FALSE,1"
    ];
    
    const csvContent = [header, ...sampleRows].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "modelo_criterios_fds.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = async () => {
    if (!file) {
      toast({ title: "Nenhum Arquivo", description: "Selecione um arquivo para importar.", variant: "warning" });
      return;
    }
    
    if (!targetPrograma) {
      toast({ title: "Programa não selecionado", description: "Selecione um programa FDS para importar os critérios.", variant: "warning" });
      return;
    }

    setSubmitting(true);
    setResult(null);
    setError(null);

    try {
      const { file_url } = await UploadFile({ file });
      const extractionResult = await ExtractDataFromUploadedFile({ file_url, json_schema: IMPORT_SCHEMA });

      if (extractionResult.status !== 'success' || !extractionResult.output?.criteria) {
        throw new Error(extractionResult.details || "Falha ao extrair dados do arquivo.");
      }

      const criteriosToCreate = extractionResult.output.criteria;
      let successCount = 0;
      let errorCount = 0;
      const errors = [];

      for (const item of criteriosToCreate) {
        try {
          const criterioData = {
            fotografiaSucessoId: targetPrograma,
            title: item["Título"],
            description: item["Descrição"] || '',
            pillar: item["Pilar"],
            weight: item["Pontuação"] || 5,
            imageRequired: item["Foto Obrigatória"] !== false,
            order: item["Ordem"] || 0
          };
          
          await Criteria.create(criterioData);
          successCount++;
        } catch (err) {
          errorCount++;
          errors.push(`Linha ${successCount + errorCount}: ${err.message}`);
        }
      }

      setResult({
        success: successCount,
        errors: errorCount,
        errorDetails: errors
      });

      if (errorCount === 0) {
        toast({ title: "Importação Concluída", description: `${successCount} critérios importados com sucesso.`, variant: "success" });
      } else {
        toast({ 
          title: "Importação Parcial", 
          description: `${successCount} critérios importados, ${errorCount} falhas.`, 
          variant: "warning" 
        });
      }
    } catch (err) {
      console.error("Erro na importação:", err);
      setError(err.message || "Erro desconhecido durante a importação.");
      toast({ title: "Erro de Importação", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = async () => {
    if (!selectedPrograma) {
      toast({ title: "Programa não selecionado", description: "Selecione um programa FDS para exportar os critérios.", variant: "warning" });
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const criteria = await Criteria.filter({ fotografiaSucessoId: selectedPrograma });
      
      if (!criteria || criteria.length === 0) {
        toast({ title: "Sem dados", description: "Não há critérios para exportar neste programa.", variant: "info" });
        setSubmitting(false);
        return;
      }
      
      const header = "Título,Descrição,Pilar,Pontuação,Foto Obrigatória,Ordem";
      const rows = criteria.map(c => {
        return [
          c.title,
          c.description || '',
          c.pillar,
          c.weight || 0,
          c.imageRequired === true ? 'TRUE' : 'FALSE',
          c.order || 0
        ].map(val => `"${val}"`).join(',');
      });
      
      const csvContent = [header, ...rows].join('\n');
      
      const programa = programas.find(p => p.id === selectedPrograma);
      const filename = `criterios_${programa?.canalNome.replace(/\s+/g, '_')}_${programa?.estado}.csv`;
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({ title: "Exportação Concluída", description: `${criteria.length} critérios exportados com sucesso.`, variant: "success" });
    } catch (err) {
      console.error("Erro na exportação:", err);
      setError(err.message || "Erro desconhecido durante a exportação.");
      toast({ title: "Erro de Exportação", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const getSelectedProgramName = () => {
    const programa = programas.find(p => p.id === selectedPrograma);
    return programa ? `${programa.canalNome} (${programa.estado})` : '';
  };

  const getTargetProgramName = () => {
    const programa = programas.find(p => p.id === targetPrograma);
    return programa ? `${programa.canalNome} (${programa.estado})` : '';
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && onClose(false)}>
      <DialogContent className="sm:max-w-md bg-white rounded-xl shadow-2xl overflow-visible">
        <DialogHeader className="p-6 border-b border-slate-200">
          <DialogTitle className="text-2xl font-semibold text-slate-800">
            Importar/Exportar Critérios FDS
          </DialogTitle>
          <DialogDescription className="text-slate-500 mt-2">
            Importe ou exporte critérios entre programas de Fotografia de Sucesso.
          </DialogDescription>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-6 pt-4">
            <TabsList className="w-full">
              <TabsTrigger value="import" className="flex-1 data-[state=active]:bg-purple-600 data-[state=active]:text-white">
                Importar Critérios
              </TabsTrigger>
              <TabsTrigger value="export" className="flex-1 data-[state=active]:bg-purple-600 data-[state=active]:text-white">
                Exportar Critérios
              </TabsTrigger>
            </TabsList>
          </div>
          
          <div className="p-6">
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Erro</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <TabsContent value="import" className="mt-0">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="targetPrograma">Programa FDS Destino</Label>
                  <Select value={targetPrograma} onValueChange={setTargetPrograma}>
                    <SelectTrigger id="targetPrograma" className="w-full">
                      <SelectValue placeholder="Selecione o programa destino" />
                    </SelectTrigger>
                    <SelectContent>
                      {programas.map(p => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.canalNome} ({p.estado})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="fileInput">Arquivo CSV/Excel</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="fileInput"
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={handleFileChange}
                      ref={fileInputRef}
                      className="flex-grow"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-shrink-0"
                      onClick={generateTemplateCSV}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Modelo
                    </Button>
                  </div>
                  <p className="text-xs text-slate-500">Formatos aceitos: CSV ou Excel</p>
                </div>
                
                {result && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-3 bg-slate-50 rounded-md border border-slate-200"
                  >
                    <h4 className="text-sm font-medium flex items-center gap-1 text-slate-700">
                      <Check className="w-4 h-4 text-green-500" /> Resultado da Importação:
                    </h4>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <Badge className="bg-green-100 text-green-800">{result.success} importados</Badge>
                      {result.errors > 0 && <Badge className="bg-red-100 text-red-800">{result.errors} falhas</Badge>}
                    </div>
                    {result.errorDetails && result.errorDetails.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-red-600 font-medium">Detalhes dos erros:</p>
                        <ul className="text-xs text-red-600 ml-4 mt-1 list-disc">
                          {result.errorDetails.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="export" className="mt-0">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="selectedPrograma">Programa FDS de Origem</Label>
                  <Select value={selectedPrograma} onValueChange={setSelectedPrograma}>
                    <SelectTrigger id="selectedPrograma" className="w-full">
                      <SelectValue placeholder="Selecione o programa origem" />
                    </SelectTrigger>
                    <SelectContent>
                      {programas.map(p => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.canalNome} ({p.estado})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {selectedPrograma && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-md"
                  >
                    <p className="text-sm text-slate-600">
                      Este arquivo incluirá todos os critérios cadastrados para o programa <strong className="text-purple-700">{getSelectedProgramName()}</strong>.
                    </p>
                  </motion.div>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>
        
        <DialogFooter className="p-6 border-t border-slate-200 bg-slate-50 flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onClose(false)}
            disabled={submitting}
            className="border-slate-300 text-slate-700"
          >
            Cancelar
          </Button>
          <Button 
            type="button"
            onClick={activeTab === 'import' ? handleImport : handleExport}
            disabled={submitting || (activeTab === 'import' && (!file || !targetPrograma)) || (activeTab === 'export' && !selectedPrograma)}
            className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : activeTab === 'import' ? (
              <FileUp className="h-4 w-4" />
            ) : (
              <FileDown className="h-4 w-4" />
            )}
            {activeTab === 'import' ? 'Importar' : 'Exportar'} Critérios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}