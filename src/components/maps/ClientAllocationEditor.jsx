import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, MapPin, User, Calendar } from 'lucide-react';
import { Client } from '@/entities/Client';
import { toast } from 'sonner';

const DIAS_MAP = {
  segunda: 'Segunda-feira',
  terca: 'Terça-feira',
  quarta: 'Quarta-feira',
  quinta: 'Quinta-feira',
  sexta: 'Sexta-feira',
  sabado: 'Sábado',
  domingo: 'Domingo'
};

const FREQ_MAP = {
  semanal: 'Semanal',
  quinzenal: 'Quinzenal',
  mensal: 'Mensal',
  bipasse: 'Bipasse'
};

export default function ClientAllocationEditor({ isOpen, onClose, client, vendedores, onUpdate }) {
  const [vendedorId, setVendedorId] = useState(client?.salespersonUserId || '');
  const [diaVisita, setDiaVisita] = useState(client?.diaVisita || '');
  const [frequencia, setFrequencia] = useState(client?.frequenciaVisita || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!vendedorId || !diaVisita) {
      toast.error('Selecione vendedor e dia de visita');
      return;
    }

    setLoading(true);
    try {
      const vendedor = vendedores.find(v => v.id === vendedorId);
      
      await Client.update(client.id, {
        salespersonUserId: vendedorId,
        salespersonName: vendedor?.full_name || '',
        diaVisita,
        frequenciaVisita: frequencia || null
      });

      toast.success('Alocação atualizada!');
      onUpdate?.();
      onClose();
    } catch (error) {
      console.error('Erro ao atualizar cliente:', error);
      toast.error('Erro ao atualizar alocação');
    } finally {
      setLoading(false);
    }
  };

  if (!client) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-purple-600" />
            Editar Alocação de Cliente
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="p-3 bg-slate-50 rounded-lg">
            <p className="font-semibold text-slate-800">{client.fantasyName}</p>
            <p className="text-sm text-slate-500">{client.companyName}</p>
            <div className="flex gap-2 mt-2">
              <Badge variant="outline">{client.codeERP}</Badge>
              {client.state && <Badge variant="outline">{client.state}</Badge>}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="w-4 h-4" />
              Vendedor Responsável
            </Label>
            <Select value={vendedorId} onValueChange={setVendedorId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o vendedor" />
              </SelectTrigger>
              <SelectContent>
                {vendedores.map(v => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Dia de Visita
            </Label>
            <Select value={diaVisita} onValueChange={setDiaVisita}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o dia" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DIAS_MAP).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Frequência de Visita</Label>
            <Select value={frequencia} onValueChange={setFrequencia}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a frequência" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Nenhuma</SelectItem>
                {Object.entries(FREQ_MAP).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}