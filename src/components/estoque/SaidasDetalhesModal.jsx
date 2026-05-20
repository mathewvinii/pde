import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const SaidasDetalhesModal = ({ isOpen, onClose, movements, materialName, clientMap }) => {
  if (!movements || movements.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">Detalhes de Saída: {materialName}</DialogTitle>
          <DialogDescription>
            Lista de todas as saídas registradas para este material no período selecionado.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <Table>
              <TableHeader className="sticky top-0 bg-white">
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Ponto de Venda</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.sort((a, b) => new Date(b.data_movimentacao) - new Date(a.data_movimentacao)).map(mov => (
                  <TableRow key={mov.id}>
                    <TableCell>{format(new Date(mov.data_movimentacao), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</TableCell>
                    <TableCell>{mov.usuario_nome}</TableCell>
                    <TableCell>{clientMap[mov.ponto_venda_id] || mov.ponto_venda_id || 'N/A'}</TableCell>
                    <TableCell className="text-right font-medium">{mov.quantidade}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SaidasDetalhesModal;