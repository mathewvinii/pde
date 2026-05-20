import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Route, MapPin, Navigation, Clock, Car, Trash2, Play, RotateCcw,
  ExternalLink, Loader2, Zap, GripVertical, Store, Home, Flag, ChevronDown, ChevronUp
} from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { toast } from 'sonner';

// ── Haversine ────────────────────────────────────────────────────────────────
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── OSRM: distância real por rodovias ────────────────────────────────────────
async function fetchOsrmDistance(pts) {
  if (pts.length < 2) return null;
  const coords = pts.map(p => `${p[1]},${p[0]}`).join(';');
  try {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=false`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes?.[0]) return null;
    return { distanceMeters: data.routes[0].distance, durationSeconds: data.routes[0].duration };
  } catch {
    return null;
  }
}

// ── Otimização (Nearest Neighbor + 2-opt) ────────────────────────────────────
function optimizeRoute(clients, startLoc = null) {
  if (clients.length <= 1) return clients;
  const unvisited = [...clients];
  const route = [];
  let cur = startLoc ? { latitude: startLoc.lat, longitude: startLoc.lng } : unvisited[0];
  if (!startLoc) route.push(unvisited.shift());

  while (unvisited.length > 0) {
    let ni = 0, nd = Infinity;
    unvisited.forEach((c, i) => {
      const d = haversine(parseFloat(cur.latitude), parseFloat(cur.longitude), parseFloat(c.latitude), parseFloat(c.longitude));
      if (d < nd) { nd = d; ni = i; }
    });
    cur = unvisited.splice(ni, 1)[0];
    route.push(cur);
  }

  let improved = true, iter = 0;
  while (improved && iter++ < 100) {
    improved = false;
    for (let i = 0; i < route.length - 1; i++) {
      for (let j = i + 2; j < route.length; j++) {
        const d1 = haversine(parseFloat(route[i].latitude), parseFloat(route[i].longitude), parseFloat(route[i + 1].latitude), parseFloat(route[i + 1].longitude))
          + haversine(parseFloat(route[j].latitude), parseFloat(route[j].longitude), parseFloat(route[(j + 1) % route.length].latitude), parseFloat(route[(j + 1) % route.length].longitude));
        const d2 = haversine(parseFloat(route[i].latitude), parseFloat(route[i].longitude), parseFloat(route[j].latitude), parseFloat(route[j].longitude))
          + haversine(parseFloat(route[i + 1].latitude), parseFloat(route[i + 1].longitude), parseFloat(route[(j + 1) % route.length].latitude), parseFloat(route[(j + 1) % route.length].longitude));
        if (d2 < d1 - 0.01) {
          route.splice(i + 1, j - i, ...route.slice(i + 1, j + 1).reverse());
          improved = true;
        }
      }
    }
  }
  return route;
}

function formatDuration(seconds) {
  const totalMin = Math.round(seconds / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ── Componente principal ─────────────────────────────────────────────────────
export default function RouteOptimizer({ selectedClients = [], onRouteOptimized, onClientRemove, onReorder, userLocation = null }) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [visitDuration, setVisitDuration] = useState(15);
  const [showLocationEdit, setShowLocationEdit] = useState(false);

  // Ponto de partida editável
  const [startAddress, setStartAddress] = useState('');
  const [startLat, setStartLat] = useState(userLocation?.lat?.toString() || '');
  const [startLng, setStartLng] = useState(userLocation?.lng?.toString() || '');

  // Ponto de retorno editável
  const [returnSameAsStart, setReturnSameAsStart] = useState(true);
  const [returnLat, setReturnLat] = useState('');
  const [returnLng, setReturnLng] = useState('');

  // Estatísticas OSRM
  const [osrmStats, setOsrmStats] = useState(null);

  const startPt = useMemo(() => {
    const la = parseFloat(startLat), lo = parseFloat(startLng);
    return !isNaN(la) && !isNaN(lo) ? [la, lo] : null;
  }, [startLat, startLng]);

  const returnPt = useMemo(() => {
    if (returnSameAsStart) return startPt;
    const la = parseFloat(returnLat), lo = parseFloat(returnLng);
    return !isNaN(la) && !isNaN(lo) ? [la, lo] : null;
  }, [returnSameAsStart, returnLat, returnLng, startPt]);

  // Estatísticas haversine (fallback instantâneo)
  const localStats = useMemo(() => {
    if (selectedClients.length === 0) return { totalDistance: 0, segments: [] };
    const pts = [];
    if (startPt) pts.push(startPt);
    selectedClients.forEach(c => pts.push([parseFloat(c.latitude), parseFloat(c.longitude)]));
    if (returnPt) pts.push(returnPt);

    let total = 0;
    const segments = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = haversine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      total += d;
      segments.push(d);
    }
    return { totalDistance: total, segments };
  }, [selectedClients, startPt, returnPt]);

  // Calcular distâncias reais via OSRM
  const calculateRealDistances = useCallback(async () => {
    if (selectedClients.length < 1) return;
    setIsCalculating(true);
    setOsrmStats(null);

    const pts = [];
    if (startPt) pts.push(startPt);
    selectedClients.forEach(c => pts.push([parseFloat(c.latitude), parseFloat(c.longitude)]));
    if (returnPt) pts.push(returnPt);

    const result = await fetchOsrmDistance(pts);
    if (result) {
      setOsrmStats(result);
      toast.success('Distâncias calculadas por rodovias!');
    } else {
      toast.error('Não foi possível calcular via OSRM. Usando estimativa.');
    }
    setIsCalculating(false);
  }, [selectedClients, startPt, returnPt]);

  // Resetar osrmStats quando rota muda
  useEffect(() => { setOsrmStats(null); }, [selectedClients]);

  const displayDistanceKm = osrmStats
    ? (osrmStats.distanceMeters / 1000).toFixed(1)
    : localStats.totalDistance.toFixed(1);

  const displayTravelTime = osrmStats
    ? formatDuration(osrmStats.durationSeconds)
    : (() => {
        const min = Math.round((localStats.totalDistance / 30) * 60);
        return formatDuration(min * 60);
      })();

  const totalTimeMin = osrmStats
    ? Math.round(osrmStats.durationSeconds / 60) + selectedClients.length * visitDuration
    : Math.round((localStats.totalDistance / 30) * 60) + selectedClients.length * visitDuration;

  const handleOptimize = useCallback(async () => {
    if (selectedClients.length < 2) { toast.info('Selecione pelo menos 2 clientes para otimizar'); return; }
    setIsOptimizing(true);
    await new Promise(r => setTimeout(r, 300));
    const loc = startPt ? { lat: startPt[0], lng: startPt[1] } : userLocation;
    const optimized = optimizeRoute(selectedClients, loc);
    onRouteOptimized?.(optimized);
    toast.success('Rota otimizada!', { description: `${optimized.length} paradas` });
    setIsOptimizing(false);
  }, [selectedClients, startPt, userLocation, onRouteOptimized]);

  const startNavigation = useCallback(() => {
    if (selectedClients.length === 0) return;
    const waypoints = selectedClients.map(c => `${parseFloat(c.latitude)},${parseFloat(c.longitude)}`);
    const destination = waypoints.pop();
    const wStr = waypoints.join('|');
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}${wStr ? `&waypoints=${wStr}` : ''}`;
    window.open(url, '_blank');
  }, [selectedClients]);

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(selectedClients);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);
    onReorder?.(items);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Route className="w-4 h-4 text-purple-600" />
            Planejador de Rota
          </CardTitle>
          <Badge variant="outline" className="text-purple-600">{selectedClients.length} cliente(s)</Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-3 overflow-hidden">

        {/* Configurar pontos de partida/retorno */}
        <div className="border rounded-lg overflow-hidden">
          <button
            className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-700 transition-colors"
            onClick={() => setShowLocationEdit(v => !v)}
          >
            <span className="flex items-center gap-2"><Home className="w-3.5 h-3.5 text-purple-500" /> Pontos de Partida e Retorno</span>
            {showLocationEdit ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showLocationEdit && (
            <div className="p-3 space-y-3 bg-white">
              {/* Partida */}
              <div>
                <Label className="text-xs text-slate-600 flex items-center gap-1 mb-1">
                  <MapPin className="w-3 h-3 text-green-500" /> Partida (Lat, Lng)
                </Label>
                <div className="flex gap-2">
                  <Input placeholder="Latitude" value={startLat} onChange={e => setStartLat(e.target.value)} className="h-7 text-xs" />
                  <Input placeholder="Longitude" value={startLng} onChange={e => setStartLng(e.target.value)} className="h-7 text-xs" />
                </div>
                {userLocation && (
                  <button className="text-xs text-purple-600 mt-1 underline" onClick={() => { setStartLat(userLocation.lat.toString()); setStartLng(userLocation.lng.toString()); }}>
                    Usar minha localização
                  </button>
                )}
              </div>

              {/* Retorno */}
              <div>
                <Label className="text-xs text-slate-600 flex items-center gap-1 mb-1">
                  <Flag className="w-3 h-3 text-red-500" /> Retorno
                </Label>
                <label className="flex items-center gap-2 text-xs text-slate-600 mb-2 cursor-pointer">
                  <input type="checkbox" checked={returnSameAsStart} onChange={e => setReturnSameAsStart(e.target.checked)} className="rounded" />
                  Mesmo que a partida
                </label>
                {!returnSameAsStart && (
                  <div className="flex gap-2">
                    <Input placeholder="Latitude" value={returnLat} onChange={e => setReturnLat(e.target.value)} className="h-7 text-xs" />
                    <Input placeholder="Longitude" value={returnLng} onChange={e => setReturnLng(e.target.value)} className="h-7 text-xs" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Estatísticas */}
        {selectedClients.length > 0 && (
          <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-lg">
            <div className="text-center">
              <Car className="w-4 h-4 mx-auto mb-1 text-blue-500" />
              <p className="text-base font-bold text-slate-800">{displayDistanceKm}</p>
              <p className="text-xs text-slate-500">km {osrmStats ? '(real)' : '(est.)'}</p>
            </div>
            <div className="text-center">
              <Clock className="w-4 h-4 mx-auto mb-1 text-amber-500" />
              <p className="text-sm font-bold text-slate-800">
                {formatDuration(totalTimeMin * 60)}
              </p>
              <p className="text-xs text-slate-500">total</p>
            </div>
            <div className="text-center">
              <Store className="w-4 h-4 mx-auto mb-1 text-green-500" />
              <p className="text-base font-bold text-slate-800">{selectedClients.length}</p>
              <p className="text-xs text-slate-500">visitas</p>
            </div>
          </div>
        )}

        {/* Tempo por visita */}
        <div className="flex items-center gap-2">
          <Label className="text-xs text-slate-600 whitespace-nowrap">Tempo/visita (min)</Label>
          <Input type="number" value={visitDuration} onChange={e => setVisitDuration(Number(e.target.value))} min={5} max={120} className="h-7 text-sm w-20" />
          {osrmStats && (
            <span className="text-xs text-green-600 ml-auto flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block" /> rodovias
            </span>
          )}
        </div>

        {/* Botões */}
        <div className="flex gap-2">
          <Button onClick={handleOptimize} disabled={selectedClients.length < 2 || isOptimizing} className="flex-1 bg-purple-600 hover:bg-purple-700" size="sm">
            {isOptimizing ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Zap className="w-4 h-4 mr-1" />}
            Otimizar
          </Button>
          <Button onClick={calculateRealDistances} disabled={selectedClients.length === 0 || isCalculating} variant="outline" size="sm" className="text-blue-600 border-blue-200 hover:bg-blue-50">
            {isCalculating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Route className="w-4 h-4" />}
          </Button>
          <Button onClick={startNavigation} disabled={selectedClients.length === 0} variant="outline" size="sm" className="text-green-600 border-green-200 hover:bg-green-50">
            <Play className="w-4 h-4" />
          </Button>
        </div>

        {/* Lista drag-and-drop */}
        {selectedClients.length > 0 ? (
          <>
            {/* Ponto de partida */}
            {startPt && (
              <div className="flex items-center gap-2 px-2 py-1.5 bg-green-50 rounded-lg border border-green-100 text-xs text-green-700">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">Partida: {startLat}, {startLng}</span>
              </div>
            )}

            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="route-clients">
                {(provided) => (
                  <ScrollArea className="flex-1">
                    <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-1.5 pr-2">
                      {selectedClients.map((client, index) => (
                        <Draggable key={client.id} draggableId={client.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={`p-2.5 rounded-lg border transition-all ${snapshot.isDragging ? 'bg-purple-50 border-purple-300 shadow-lg' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                            >
                              <div className="flex items-center gap-2">
                                <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500">
                                  <GripVertical className="w-4 h-4" />
                                </div>
                                <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                                  {index + 1}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-xs text-slate-800 truncate">{client.fantasyName || client.companyName}</p>
                                  <p className="text-[10px] text-slate-400 truncate">{client.city}</p>
                                </div>
                                <div className="flex items-center gap-0.5">
                                  <Button size="sm" variant="ghost" onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${client.latitude},${client.longitude}`, '_blank')} className="h-6 w-6 p-0 text-blue-400 hover:text-blue-600">
                                    <Navigation className="w-3 h-3" />
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => onClientRemove?.(client.id)} className="h-6 w-6 p-0 text-red-300 hover:text-red-500">
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                              {index < selectedClients.length - 1 && localStats.segments[startPt ? index + 1 : index] !== undefined && (
                                <div className="mt-1.5 flex items-center justify-center text-[10px] text-slate-300 gap-1">
                                  <Car className="w-2.5 h-2.5" />
                                  {(localStats.segments[startPt ? index + 1 : index] ?? 0).toFixed(1)} km
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  </ScrollArea>
                )}
              </Droppable>
            </DragDropContext>

            {/* Ponto de retorno */}
            {returnPt && (
              <div className="flex items-center gap-2 px-2 py-1.5 bg-red-50 rounded-lg border border-red-100 text-xs text-red-600">
                <Flag className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">Retorno: {returnSameAsStart ? `${startLat}, ${startLng}` : `${returnLat}, ${returnLng}`}</span>
              </div>
            )}

            <Button variant="outline" size="sm" onClick={() => onReorder?.([])} className="text-slate-500 w-full">
              <RotateCcw className="w-3.5 h-3.5 mr-2" /> Limpar Rota
            </Button>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <MapPin className="w-10 h-10 text-slate-200 mb-3" />
            <p className="text-sm text-slate-500">Nenhum cliente selecionado</p>
            <p className="text-xs text-slate-400 mt-1">Clique nos marcadores do mapa para adicionar à rota</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}