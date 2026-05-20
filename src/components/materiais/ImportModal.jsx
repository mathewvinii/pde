
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, Download, Loader2, CheckCircle, AlertTriangle, Info, FileText } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { UploadFile, ExtractDataFromUploadedFile } from '@/integrations/Core';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { EstoqueMovimentacao } from '@/entities/EstoqueMovimentacao';

export default function ImportModal({ isOpen, onOpenChange, onSuccess, userRevendas, currentUser }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRevendaForStock, setSelectedRevendaForStock] = useState('');
  const [importStatus, setImportStatus] = useState({
    message: '',
    type: 'info', // 'info', 'success', 'error', 'warning'
    details: ''
  });

  const handleExportLayout = () => {
    const headers = "codigo_material,descricao_material,tipo_material,imagem_material,estoque_inicial";
    const exampleRow = "MAT001,Exemplo Material,Material Leve,https://exemplo.com/imagem.jpg,10";
    const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + exampleRow;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "layout_importacao_materiais.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileChange = (event) => {
    setSelectedFile(event.target.files[0]);
    setImportStatus({ message: '', type: 'info', details: '' });
  };
  
  const resetState = () => {
    setSelectedFile(null);
    setIsLoading(false);
    setSelectedRevendaForStock('');
    setImportStatus({ message: '', type: 'info', details: '' });
  };

  const handleImport = async () => {
    if (!selectedFile) {
      setImportStatus({ 
        ...importStatus, 
        message: 'Por favor, selecione um arquivo CSV.', 
        type: 'error',
        details: '' 
      });
      return;
    }

    setIsLoading(true);
    setImportStatus({ 
      ...importStatus, 
      message: 'Fazendo upload do arquivo...', 
      type: 'info',
      details: '' 
    });

    try {
      const uploadResult = await UploadFile({ file: selectedFile });
      setImportStatus({ 
        ...importStatus, 
        message: 'Extraindo e validando dados do arquivo...', 
        type: 'info',
        details: '' 
      });
      
      const jsonSchema = {
        type: "array",
        items: {
          type: "object",
          properties: {
            codigo_material: { type: "string" },
            descricao_material: { type: "string" },
            tipo_material: { type: "string", enum: ["Material Leve", "Semi Durável", "Material Pesado"] },
            imagem_material: { type: "string" },
            estoque_inicial: { type: "number" }
          },
          required: ["codigo_material", "descricao_material", "tipo_material"]
        }
      };

      const extractionResult = await ExtractDataFromUploadedFile({
        file_url: uploadResult.file_url,
        json_schema: jsonSchema
      });

      if (extractionResult.status === 'error' || !extractionResult.output) {
        let errorMessage = "Não foi possível extrair dados do arquivo.";
        let errorDetails = extractionResult.details || "Erro desconhecido";
        
        // Verificar se é erro de codificação
        if (errorDetails.includes('Invalid unicode') || errorDetails.includes('not utf-8 encoded')) {
          errorMessage = "Erro de codificação do arquivo CSV";
          errorDetails = `O arquivo não está em codificação UTF-8. Para corrigir:
          
1. Abra o arquivo CSV no Excel ou LibreOffice
2. Vá em "Salvar Como"
3. Escolha o formato "CSV UTF-8 (delimitado por vírgula)"
4. Salve o arquivo e tente importar novamente

Ou certifique-se de que o arquivo foi salvo com codificação UTF-8.`;
        } else if (errorDetails.includes('CSV Error on Line')) {
          errorMessage = "Erro na estrutura do arquivo CSV";
          const lineMatch = errorDetails.match(/Line: (\d+)/);
          const line = lineMatch ? lineMatch[1] : 'desconhecida';
          errorDetails = `Erro na linha ${line} do arquivo. Verifique se:
          
1. Todas as linhas têm o mesmo número de colunas
2. Não há caracteres especiais ou quebras de linha indevidas
3. O arquivo está no formato CSV correto`;
        }
        
        throw new Error(`${errorMessage}\n\nDetalhes técnicos: ${errorDetails}`);
      }
      
      const materialsToProcess = extractionResult.output;
      
      if (!materialsToProcess || materialsToProcess.length === 0) {
        throw new Error("O arquivo não contém dados válidos para importar.");
      }
      
      setImportStatus({ 
        message: `Validando ${materialsToProcess.length} registros...`, 
        type: 'info', 
        details: ''
      });

      const materialPayloads = [];
      const stockMap = new Map();
      const importErrors = [];

      materialsToProcess.forEach((item, index) => {
        if (!item.codigo_material || !item.descricao_material || !item.tipo_material) {
          importErrors.push(`Linha ${index + 2}: Campos obrigatórios (codigo_material, descricao_material, tipo_material) estão faltando.`);
          return;
        }
        const materialPayload = {
          codigo_material: String(item.codigo_material).trim(),
          descricao_material: String(item.descricao_material).trim(),
          tipo_material: item.tipo_material || 'Material Leve', 
          imagem_material: item.imagem_material ? String(item.imagem_material).trim() : null
        };
        materialPayloads.push(materialPayload);

        if (selectedRevendaForStock && selectedRevendaForStock !== 'none' && item.estoque_inicial && parseFloat(item.estoque_inicial) > 0) {
          stockMap.set(materialPayload.codigo_material, parseFloat(item.estoque_inicial));
        }
      });
      
      if (importErrors.length > 0) {
        const errorDetails = importErrors.slice(0, 5).join('\n'); // Mostra apenas os primeiros 5 erros
        const moreErrors = importErrors.length > 5 ? `\n... e mais ${importErrors.length - 5} erro(s).` : '';
        throw new Error(`Erros de validação encontrados na leitura do CSV:\n${errorDetails}${moreErrors}`);
      }
      
      setImportStatus({ 
          message: `Importando ${materialPayloads.length} materiais...`, 
          type: 'info', 
          details: ''
      });
      
      const createdMaterials = await MaterialMerch.bulkCreate(materialPayloads);
      let stockMovementsCreated = 0;

      if (stockMap.size > 0 && createdMaterials && createdMaterials.length > 0) {
        setImportStatus({ 
            message: `Atualizando estoque para ${stockMap.size} materiais...`, 
            type: 'info', 
            details: ''
        });

        const stockMovementPayloads = createdMaterials
          .filter(material => stockMap.has(material.codigo_material))
          .map(material => ({
            material_id: material.id,
            data_movimentacao: new Date().toISOString(),
            tipo_movimentacao: 'Saldo Inicial',
            quantidade: stockMap.get(material.codigo_material),
            usuario_id: currentUser?.id || 'import-user',
            usuario_nome: currentUser?.full_name || 'Importação CSV',
            revenda_id: selectedRevendaForStock,
            observacoes: `Saldo inicial importado via CSV - Material: ${material.codigo_material}`
          }));

        if(stockMovementPayloads.length > 0) {
            await EstoqueMovimentacao.bulkCreate(stockMovementPayloads);
            stockMovementsCreated = stockMovementPayloads.length;
        }
      }

      setImportStatus({ 
        message: `Sucesso! ${createdMaterials.length} materiais importados e ${stockMovementsCreated} estoques atualizados.`, 
        type: 'success',
        details: ''
      });
      
      onSuccess();
      setTimeout(() => {
        onOpenChange(false);
        resetState();
      }, 3000);

    } catch (error) {
      const errorMessage = error.message || 'Erro desconhecido durante a importação';
      let userFriendlyMessage = 'Falha na importação';
      if (error.message.includes('429')) {
          userFriendlyMessage = "Muitas solicitações enviadas. Tente novamente em alguns instantes.";
      }

      setImportStatus({ 
        message: userFriendlyMessage, 
        type: 'error',
        details: errorMessage
      });
      console.error("Erro na importação:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = () => {
    switch (importStatus.type) {
      case 'success': return <CheckCircle className="w-5 h-5 flex-shrink-0" />;
      case 'error': return <AlertTriangle className="w-5 h-5 flex-shrink-0" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 flex-shrink-0" />;
      default: return isLoading ? <Loader2 className="w-5 h-5 flex-shrink-0 animate-spin" /> : <Info className="w-5 h-5 flex-shrink-0" />;
    }
  };

  const getStatusColor = () => {
    switch (importStatus.type) {
      case 'success': return 'bg-green-50 text-green-800 border-green-200';
      case 'error': return 'bg-red-50 text-red-800 border-red-200';
      case 'warning': return 'bg-yellow-50 text-yellow-800 border-yellow-200';
      default: return 'bg-blue-50 text-blue-800 border-blue-200';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { onOpenChange(open); if(!open) resetState();}}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Importar Cadastro de Materiais</DialogTitle>
          <DialogDescription>
            Faça o upload de um arquivo CSV com os dados dos materiais
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Instruções e Template */}
          <Alert>
            <FileText className="h-4 w-4" />
            <AlertDescription>
              <strong>Formato do arquivo:</strong> Use o botão abaixo para baixar o modelo correto do CSV.
              Certifique-se de que o arquivo está salvo em codificação <strong>UTF-8</strong>.
            </AlertDescription>
          </Alert>

          <div className="flex justify-center">
            <Button variant="outline" onClick={handleExportLayout} className="w-full max-w-xs">
              <Download className="w-4 h-4 mr-2" />
              Baixar Modelo do CSV
            </Button>
          </div>
          
          {/* Seleção do arquivo */}
          <div>
            <Label htmlFor="material-file">Selecione o arquivo CSV</Label>
            <Input 
              id="material-file" 
              type="file" 
              accept=".csv" 
              onChange={handleFileChange} 
              disabled={isLoading} 
              className="mt-1"
            />
          </div>

          {/* Seleção da revenda para estoque */}
          <div>
            <Label htmlFor="revendaEstoque">Estoque Inicial (Opcional)</Label>
            <Select
              value={selectedRevendaForStock}
              onValueChange={setSelectedRevendaForStock}
              disabled={isLoading}
            >
              <SelectTrigger id="revendaEstoque" className="mt-1">
                <SelectValue placeholder="Aplicar estoque inicial a uma revenda..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Não adicionar estoque</SelectItem>
                {userRevendas.map(revenda => (
                  <SelectItem key={revenda.id} value={revenda.id}>{revenda.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500 mt-1">
              Se uma revenda for selecionada, o valor da coluna 'estoque_inicial' será adicionado a ela.
            </p>
          </div>

          {/* Status da importação */}
          {importStatus.message && (
            <div className={`p-4 rounded-md border ${getStatusColor()}`}>
              <div className="flex items-start gap-3">
                {getStatusIcon()}
                <div className="flex-grow">
                  <p className="font-medium">{importStatus.message}</p>
                  
                  {/* Detalhes do erro */}
                  {importStatus.details && (
                    <div className="mt-3 p-3 bg-white/50 rounded border text-sm">
                      <pre className="whitespace-pre-wrap font-mono text-xs">{importStatus.details}</pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            {importStatus.type === 'error' || importStatus.type === 'warning' ? 'Fechar' : 'Cancelar'}
          </Button>
          <Button onClick={handleImport} disabled={isLoading || !selectedFile}>
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2"/>
                Iniciar Importação
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
