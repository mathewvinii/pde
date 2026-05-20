
import React, { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input"; // Para o file input
import { Loader2, FileUp, FileDown, AlertTriangle } from 'lucide-react';
import { Criterio } from '@/entities/Criterio';
import { useToast } from "@/components/ui/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Função para converter CSV para JSON (simples, pode precisar de uma lib para casos complexos)
const csvToJson = (csvString) => {
  const lines = csvString.split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  const result = [];
  for (let i = 1; i < lines.length; i++) {
    const obj = {};
    const currentline = lines[i].split(',');
    if (currentline.length === headers.length) {
      headers.forEach((header, j) => {
        obj[header] = currentline[j].trim();
      });
      result.push(obj);
    }
  }
  return result;
};

// Função para gerar CSV modelo
const generateCsvTemplate = () => {
  const headers = ["nome", "descricao", "pilar", "pontuacao", "obrigatorio", "ordem"];
  const exampleRow = ["Nome do Critério Exemplo", "Descrição detalhada do critério", "PRESENÇA", "10", "false", "0"];
  const csvContent = "data:text/csv;charset=utf-8," 
    + headers.join(",") + "\n"
    + exampleRow.join(",");
  
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "modelo_fds.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};


export default function ImportExportModal({ isOpen, onClose, canais }) {
  const [selectedCanalId, setSelectedCanalId] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const { toast } = useToast();

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile && selectedFile.type === "text/csv") {
      setFile(selectedFile);
      setError(null);
    } else {
      setFile(null);
      setError("Por favor, selecione um arquivo CSV.");
    }
  };

  const handleImport = async () => {
    if (!file || !selectedCanalId) {
      setError("Selecione um canal e um arquivo CSV para importar.");
      return;
    }

    setError(null);
    setSubmitting(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const csvData = e.target.result;
        const jsonData = csvToJson(csvData);

        if (!jsonData || jsonData.length === 0) {
          throw new Error("O arquivo CSV está vazio ou em formato inválido.");
        }

        // Validar cabeçalhos esperados
        const expectedHeaders = ["nome", "pilar", "pontuacao"];
        const actualHeaders = Object.keys(jsonData[0]);
        const missingHeaders = expectedHeaders.filter(h => !actualHeaders.includes(h));
        if(missingHeaders.length > 0) {
            throw new Error(`Cabeçalhos faltando no CSV: ${missingHeaders.join(', ')}`);
        }


        const criteriosParaCriar = jsonData.map(item => ({
          nome: item.nome,
          descricao: item.descricao || '',
          pilar: item.pilar?.toUpperCase(), // Garantir que pilar está em maiúsculo
          pontuacao: parseInt(item.pontuacao, 10) || 0,
          obrigatorio: item.obrigatorio === 'true' || item.obrigatorio === 'TRUE',
          canalId: selectedCanalId,
          ordem: parseInt(item.ordem, 10) || 0
        }));
        
        // Validar pilares
        const validPilares = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];
        for(const crit of criteriosParaCriar) {
            if(!crit.nome) throw new Error(`Critério sem nome encontrado.`);
            if(!validPilares.includes(crit.pilar)) throw new Error(`Pilar inválido '${crit.pilar}' para o critério '${crit.nome}'. Use: ${validPilares.join(', ')}.`);
            if(isNaN(crit.pontuacao) || crit.pontuacao <= 0) throw new Error(`Pontuação inválida para o critério '${crit.nome}'. Deve ser um número maior que zero.`);
        }

        // Limpar critérios existentes para este canal (opcional, depende da lógica de negócio)
        // const existingCriterios = await Criterio.filter({ canalId: selectedCanalId });
        // for (const crit of existingCriterios) {
        //   await Criterio.delete(crit.id);
        // }

        // Criar novos critérios
        for (const criterio of criteriosParaCriar) {
          await Criterio.create(criterio);
        }
        
        toast({ title: "Sucesso", description: `${criteriosParaCriar.length} critérios importados com sucesso!`, variant: "success"});
        onClose(true); // Fechar e atualizar
      } catch (err) {
        console.error("Erro ao importar FDS:", err);
        setError(`Erro na importação: ${err.message}`);
        toast({ title: "Erro na Importação", description: err.message, variant: "destructive"});
      } finally {
        setSubmitting(false);
        setFile(null);
        if(fileInputRef.current) fileInputRef.current.value = ""; // Limpar o input de arquivo
      }
    };
    reader.readAsText(file);
  };
  
  useEffect(() => { // Resetar estado quando o modal é aberto/fechado
    if(!isOpen) {
        setSelectedCanalId('');
        setFile(null);
        setError(null);
        if(fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={() => !submitting && onClose(false)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Importar/Exportar FDS</DialogTitle>
          <DialogDescription>
            Importe uma Fotografia de Sucesso (FDS) via CSV ou exporte um modelo para preenchimento.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-6 py-4">
          {error && (
             <Alert variant="destructive" className="mb-3">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Erro na Importação</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
          )}

          <div>
            <h3 className="text-md font-semibold mb-2 text-gray-700">Exportar Modelo CSV</h3>
            <Button
              variant="outline"
              onClick={generateCsvTemplate}
              className="w-full flex items-center gap-2 border-gray-300 text-gray-700"
            >
              <FileDown size={16} /> Baixar Modelo
            </Button>
            <p className="text-xs text-gray-500 mt-1">Use este modelo para preencher os critérios da FDS.</p>
          </div>

          <hr/>

          <div>
            <h3 className="text-md font-semibold mb-2 text-gray-700">Importar FDS de CSV</h3>
            <div className="grid gap-3">
              <div>
                <Label htmlFor="canal-select" className="text-sm font-medium">
                  Selecione o Canal <span className="text-red-500">*</span>
                </Label>
                <Select value={selectedCanalId} onValueChange={setSelectedCanalId}>
                  <SelectTrigger id="canal-select" className="border-gray-300">
                    <SelectValue placeholder="Escolha um canal..." />
                  </SelectTrigger>
                  <SelectContent>
                    {canais.filter(c => c.status === 'ativo').map(canal => (
                      <SelectItem key={canal.id} value={canal.id}>
                        {canal.nome} ({canal.estado})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="csv-file" className="text-sm font-medium">
                  Arquivo CSV <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="csv-file"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  ref={fileInputRef}
                  className="border-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                />
              </div>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onClose(false)}
            disabled={submitting}
            className="border-gray-300 text-gray-700"
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleImport}
            disabled={submitting || !file || !selectedCanalId}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Importando...
              </>
            ) : (
              <>
                <FileUp className="mr-2 h-4 w-4" />
                Importar CSV
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
