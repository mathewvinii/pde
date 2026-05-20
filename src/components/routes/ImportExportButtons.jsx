import React, { useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Upload, Download, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useState } from 'react';

const ImportExportButtons = ({ onImport }) => {
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/csv') {
      setError('Por favor, selecione um arquivo CSV válido.');
      return;
    }

    try {
      await onImport(file);
      setShowImportDialog(false);
      setError(null);
    } catch (err) {
      setError('Erro ao processar o arquivo. Verifique o formato e tente novamente.');
    }

    // Clear the input
    fileInputRef.current.value = '';
  };

  const downloadTemplate = () => {
    // Create CSV template
    const headers = "Data,Cliente,Formulário,Resposta,Observações\n";
    const template = headers + "DD/MM/AAAA,Nome do Cliente,Nome do Formulário,Valor,Notas\n";
    
    // Create and download file
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'template_fds.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        className="bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
        onClick={() => setShowImportDialog(true)}
      >
        <Upload className="w-4 h-4 mr-2" />
        Importar FDS (CSV)
      </Button>
      
      <Button
        variant="outline"
        className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
        onClick={downloadTemplate}
      >
        <Download className="w-4 h-4 mr-2" />
        Exportar Layout CSV
      </Button>

      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Importar arquivo FDS</DialogTitle>
            <DialogDescription>
              Selecione um arquivo CSV com os dados das avaliações.
              Certifique-se de seguir o layout padrão do template.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-md file:border-0
                file:text-sm file:font-semibold
                file:bg-purple-50 file:text-purple-700
                hover:file:bg-purple-100
                cursor-pointer"
            />
            
            <div className="bg-yellow-50 p-4 rounded-md">
              <p className="text-sm text-yellow-800">
                <strong>Dica:</strong> Baixe o template CSV primeiro para garantir o formato correto dos dados.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ImportExportButtons;