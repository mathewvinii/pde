import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, Save, MapPin, Clock, Users, Eye } from 'lucide-react';
import { JornadaVendedor } from '@/entities/JornadaVendedor';
import { PrioritizationMatrix } from '@/entities/PrioritizationMatrix';
import { User } from '@/entities/User';
import { toast } from 'sonner';

import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';

function MapBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) {
      map.setView(points[0], 14);
    } else if (points.length >= 2) {
      map.fitBounds(points, { padding: [30, 30] });
    }
  }, [points, map]);
  return null;
}

function PointsPreviewMap({ partidaLat, partidaLng, retornoLat, retornoLng }) {
  const hasPartida = partidaLat !== '' && partidaLng !== '' && !isNaN(parseFloat(partidaLat)) && !isNaN(parseFloat(partidaLng));
  const hasRetorno = retornoLat !== '' && retornoLng !== '' && !isNaN(parseFloat(retornoLat)) && !isNaN(parseFloat(retornoLng));

  if (!hasPartida && !hasRetorno) return null;

  const pLat = parseFloat(partidaLat), pLng = parseFloat(partidaLng);
  const rLat = parseFloat(retornoLat), rLng = parseFloat(retornoLng);
  const isSame = hasPartida && hasRetorno && pLat === rLat && pLng === rLng;

  const points = [];
  if (hasPartida) points.push([pLat, pLng]);
  if (hasRetorno && !isSame) points.push([rLat, rLng]);

  const center = points[0] || [-15, -50];

  const makeIcon = (color, label) => {
    if (!window.L) return undefined;
    return window.L.divIcon({
      html: `<div style="background:${color};width:22px;height:22px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:bold;color:white">${label}</div>`,
      className: '', iconSize: [22, 22], iconAnchor: [11, 11]
    });
  };

  return (
    <div className="rounded-lg overflow-hidden border border-slate-200 shadow-sm" style={{ height: 200 }}>
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }} attributionControl={false} zoomControl={true}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapBounds points={points.length ? points : [center]} />
        {hasPartida && (
          <Marker position={[pLat, pLng]} icon={makeIcon('#10b981', 'S')}>
            <Popup>Ponto de Saída<br/>{pLat.toFixed(5)}, {pLng.toFixed(5)}</Popup>
          </Marker>
        )}
        {hasRetorno && !isSame && (
          <Marker position={[rLat, rLng]} icon={makeIcon('#ef4444', 'R')}>
            <Popup>Ponto de Retorno<br/>{rLat.toFixed(5)}, {rLng.toFixed(5)}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}

const DIAS_SEMANA = [
  { key: 'segunda', label: 'Segunda-feira' },
  { key: 'terca', label: 'Terça-feira' },
  { key: 'quarta', label: 'Quarta-feira' },
  { key: 'quinta', label: 'Quinta-feira' },
  { key: 'sexta', label: 'Sexta-feira' },
  { key: 'sabado', label: 'Sábado' },
  { key: 'domingo', label: 'Domingo' }
];

export default function JornadaVendedorModal({ isOpen, onClose, jornada, vendedores, revendas }) {
  const [formData, setFormData] = useState({
    vendedorUserId: '',
    vendedorNome: '',
    revendaId: '',
    revendaNome: '',
    pontoPartida: '',
    pontoPartidaLat: '',
    pontoPartidaLng: '',
    pontoRetornoLat: '',
    pontoRetornoLng: '',
    jornadaSemanal: {
      segunda: 0, terca: 0, quarta: 0,
      quinta: 0, sexta: 0, sabado: 0, domingo: 0
    },
    tempoMedioVisita: 30,
    tempoPorMatriz: {},
    status: 'ativo'
  });
  const [loading, setLoading] = useState(false);
  const [matrizes, setMatrizes] = useState([]);
  const [aplicarParaTodos, setAplicarParaTodos] = useState(false);
  const [vendedoresDaRevenda, setVendedoresDaRevenda] = useState([]);
  const [existingJornada, setExistingJornada] = useState(null);

  useEffect(() => {
    PrioritizationMatrix.filter({ status: 'ativo' }).then(m => setMatrizes(m)).catch(() => {});
  }, []);

  useEffect(() => {
    if (jornada) {
      setFormData({ pontoRetornoLat: '', pontoRetornoLng: '', tempoPorMatriz: {}, ...jornada });
    } else {
      setFormData({
        vendedorUserId: '',
        vendedorNome: '',
        revendaId: '',
        revendaNome: '',
        pontoPartida: '',
        pontoPartidaLat: '',
        pontoPartidaLng: '',
        pontoRetornoLat: '',
        pontoRetornoLng: '',
        jornadaSemanal: {
          segunda: 0, terca: 0, quarta: 0,
          quinta: 0, sexta: 0, sabado: 0, domingo: 0
        },
        tempoMedioVisita: 30,
        tempoPorMatriz: {},
        status: 'ativo'
      });
    }
    setAplicarParaTodos(false);
    setVendedoresDaRevenda([]);
  }, [jornada, isOpen]);

  const handleVendedorChange = async (vendedorId) => {
    const vendedor = vendedores.find(v => v.id === vendedorId);
    setFormData(prev => ({
      ...prev,
      vendedorUserId: vendedorId,
      vendedorNome: vendedor?.full_name || ''
    }));

    // Buscar jornada existente para pré-preencher coordenadas
    if (vendedorId) {
      try {
        const jornadas = await JornadaVendedor.filter({ vendedorUserId: vendedorId });
        if (jornadas && jornadas.length > 0) {
          const j = jornadas[0];
          setExistingJornada(j);
          setFormData(prev => ({
            ...prev,
            vendedorUserId: vendedorId,
            vendedorNome: vendedor?.full_name || '',
            pontoPartida: j.pontoPartida || prev.pontoPartida,
            pontoPartidaLat: j.pontoPartidaLat ?? prev.pontoPartidaLat,
            pontoPartidaLng: j.pontoPartidaLng ?? prev.pontoPartidaLng,
            pontoRetornoLat: j.pontoRetornoLat ?? prev.pontoRetornoLat,
            pontoRetornoLng: j.pontoRetornoLng ?? prev.pontoRetornoLng,
          }));
          toast.info('Coordenadas da jornada anterior carregadas para validação.');
        } else {
          setExistingJornada(null);
        }
      } catch (e) {
        setExistingJornada(null);
      }
    } else {
      setExistingJornada(null);
    }
  };

  const handleRevendaChange = async (revendaId) => {
    const revenda = revendas.find(r => r.id === revendaId);
    setFormData(prev => ({
      ...prev,
      revendaId,
      revendaNome: revenda?.name || '',
      // Se mudou a revenda e está no modo "todos", limpar vendedor
      vendedorUserId: aplicarParaTodos ? '' : prev.vendedorUserId,
      vendedorNome: aplicarParaTodos ? '' : prev.vendedorNome,
    }));
    // Buscar vendedores desta revenda
    if (revendaId) {
      const todos = await User.filter({ revendaIds: revendaId }).catch(() => []);
      const filtrados = (todos.length ? todos : vendedores).filter(v =>
        v.revendaIds?.includes(revendaId) || vendedores.some(vv => vv.id === v.id && vv.revendaIds?.includes(revendaId))
      );
      // fallback: filtrar pelo array local de vendedores
      const local = vendedores.filter(v => v.revendaIds?.includes(revendaId));
      setVendedoresDaRevenda(local.length ? local : vendedores);
    }
  };

  const handleJornadaChange = (dia, horas) => {
    setFormData(prev => ({
      ...prev,
      jornadaSemanal: {
        ...prev.jornadaSemanal,
        [dia]: parseFloat(horas) || 0
      }
    }));
  };

  const handleGeocodeAddress = async () => {
    if (!formData.pontoPartida) {
      toast.error('Digite um endereço para buscar');
      return;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(formData.pontoPartida)}`
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        setFormData(prev => ({
          ...prev,
          pontoPartidaLat: parseFloat(data[0].lat),
          pontoPartidaLng: parseFloat(data[0].lon)
        }));
        toast.success('Coordenadas encontradas!');
      } else {
        toast.error('Endereço não encontrado');
      }
    } catch (error) {
      toast.error('Erro ao buscar coordenadas');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.revendaId) {
      toast.error('Selecione a revenda');
      return;
    }

    if (!aplicarParaTodos && !formData.vendedorUserId) {
      toast.error('Selecione o vendedor ou ative a opção "Todos os vendedores da revenda"');
      return;
    }

    setLoading(true);
    try {
      if (aplicarParaTodos && !jornada?.id) {
        // Criar uma jornada para cada vendedor da revenda
        const alvo = vendedoresDaRevenda.length ? vendedoresDaRevenda : vendedores;
        const vendedoresRevenda = alvo.filter(v => v.revendaIds?.includes(formData.revendaId));
        if (vendedoresRevenda.length === 0) {
          toast.error('Nenhum vendedor encontrado para esta revenda');
          setLoading(false);
          return;
        }
        await Promise.all(vendedoresRevenda.map(v =>
          JornadaVendedor.create({
            ...formData,
            vendedorUserId: v.id,
            vendedorNome: v.full_name || ''
          })
        ));
        toast.success(`${vendedoresRevenda.length} jornada(s) criada(s) com sucesso!`);
      } else if (jornada?.id) {
        await JornadaVendedor.update(jornada.id, formData);
        toast.success('Jornada atualizada com sucesso!');
      } else {
        await JornadaVendedor.create(formData);
        toast.success('Jornada criada com sucesso!');
      }
      onClose(true);
    } catch (error) {
      console.error('Erro ao salvar jornada:', error);
      toast.error('Erro ao salvar jornada');
    } finally {
      setLoading(false);
    }
  };

  const totalHorasSemana = Object.values(formData.jornadaSemanal || {}).reduce((sum, h) => sum + (parseFloat(h) || 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {jornada ? 'Editar Jornada' : 'Nova Jornada de Vendedor'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informações Básicas */}
          <div className="space-y-4">
            {/* Revenda */}
            <div className="space-y-2">
              <Label>Revenda *</Label>
              <Select
                value={formData.revendaId}
                onValueChange={handleRevendaChange}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a revenda" />
                </SelectTrigger>
                <SelectContent>
                  {revendas.map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Toggle: todos os vendedores */}
            {!jornada && (
              <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-blue-800">Todos os vendedores da revenda</p>
                    <p className="text-xs text-blue-500">Cria a mesma jornada para todos os vendedores vinculados</p>
                  </div>
                </div>
                <Switch
                  checked={aplicarParaTodos}
                  onCheckedChange={(v) => {
                    setAplicarParaTodos(v);
                    if (v) setFormData(prev => ({ ...prev, vendedorUserId: '', vendedorNome: '' }));
                  }}
                />
              </div>
            )}

            {/* Vendedor (somente quando não é "todos") */}
            {!aplicarParaTodos && (
              <div className="space-y-2">
                <Label>Vendedor *</Label>
                <Select
                  value={formData.vendedorUserId}
                  onValueChange={handleVendedorChange}
                  disabled={!!jornada}
                >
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
            )}

            <div className="space-y-2">
              <Label className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-green-600" /> Ponto de Partida (coordenadas)</Label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-slate-500">Latitude</Label>
                  <Input
                    type="number"
                    step="any"
                    value={formData.pontoPartidaLat}
                    onChange={(e) => setFormData(prev => ({ ...prev, pontoPartidaLat: parseFloat(e.target.value) || '' }))}
                    placeholder="-12.971234"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Longitude</Label>
                  <Input
                    type="number"
                    step="any"
                    value={formData.pontoPartidaLng}
                    onChange={(e) => setFormData(prev => ({ ...prev, pontoPartidaLng: parseFloat(e.target.value) || '' }))}
                    placeholder="-38.501234"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-red-600" /> Ponto de Retorno (coordenadas)</Label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-slate-500">Latitude</Label>
                  <Input
                    type="number"
                    step="any"
                    value={formData.pontoRetornoLat}
                    onChange={(e) => setFormData(prev => ({ ...prev, pontoRetornoLat: parseFloat(e.target.value) || '' }))}
                    placeholder="-12.971234"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Longitude</Label>
                  <Input
                    type="number"
                    step="any"
                    value={formData.pontoRetornoLng}
                    onChange={(e) => setFormData(prev => ({ ...prev, pontoRetornoLng: parseFloat(e.target.value) || '' }))}
                    placeholder="-38.501234"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-400">Se diferente do ponto de partida. A distância de retorno é incluída no deslocamento diário.</p>
            </div>

            {/* Visualização no mapa */}
            {(formData.pontoPartidaLat || formData.pontoRetornoLat) && (
              <div className="space-y-2">
                <Label className="flex items-center gap-1 text-slate-600">
                  <Eye className="w-3.5 h-3.5" /> Visualização dos pontos no mapa
                </Label>
                <div className="flex gap-4 text-xs text-slate-500 mb-1">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Saída</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Retorno</span>
                </div>
                <PointsPreviewMap
                  partidaLat={formData.pontoPartidaLat}
                  partidaLng={formData.pontoPartidaLng}
                  retornoLat={formData.pontoRetornoLat}
                  retornoLng={formData.pontoRetornoLng}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Tempo Padrão de Visita (minutos)</Label>
              <Input
                type="number"
                value={formData.tempoMedioVisita}
                onChange={(e) => setFormData(prev => ({ ...prev, tempoMedioVisita: parseInt(e.target.value) || 30 }))}
                min="1"
              />
              <p className="text-xs text-slate-400">Usado quando não há tempo específico por matriz</p>
            </div>
          </div>

          {/* Tempo por Matriz de Priorização */}
          {matrizes.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-600" />
                <Label className="text-base font-semibold">Tempo de Atendimento por Matriz (min)</Label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {matrizes.map(matriz => (
                  <div key={matriz.id} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <Label className="text-sm font-medium text-purple-800">{matriz.name}</Label>
                    <Input
                      type="number"
                      min="1"
                      max="240"
                      value={formData.tempoPorMatriz?.[matriz.name] ?? formData.tempoMedioVisita}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        tempoPorMatriz: {
                          ...prev.tempoPorMatriz,
                          [matriz.name]: parseInt(e.target.value) || formData.tempoMedioVisita
                        }
                      }))}
                      className="w-20 h-8"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Jornada Semanal */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Jornada Semanal (Horas)</Label>
              <span className="text-sm text-slate-600">Total: {totalHorasSemana}h/semana</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {DIAS_SEMANA.map(dia => (
                <div key={dia.key} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <Label className="text-sm">{dia.label}</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    max="12"
                    value={formData.jornadaSemanal[dia.key] || 0}
                    onChange={(e) => handleJornadaChange(dia.key, e.target.value)}
                    className="w-20 h-8"
                  />
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onClose(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}