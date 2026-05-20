import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Loader2, BarChart3, TrendingUp, MapPin, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function loadLeaflet() {
  return new Promise((resolve) => {
    if (window.L) { resolve(window.L); return; }
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => resolve(window.L);
      document.head.appendChild(script);
    } else {
      const check = setInterval(() => { if (window.L) { clearInterval(check); resolve(window.L); } }, 100);
    }
  });
}

// Coordenadas aproximadas dos estados brasileiros
const STATE_COORDS = {
  AC: [-9.97, -67.81], AL: [-9.57, -36.78], AP: [1.41, -51.77], AM: [-3.47, -65.10],
  BA: [-12.97, -41.71], CE: [-5.20, -39.53], DF: [-15.78, -47.93], ES: [-19.19, -40.34],
  GO: [-15.83, -49.84], MA: [-5.42, -45.44], MT: [-12.64, -55.42], MS: [-20.51, -54.54],
  MG: [-18.51, -44.55], PA: [-3.99, -52.19], PB: [-7.24, -36.78], PR: [-24.89, -51.55],
  PE: [-8.81, -36.95], PI: [-7.72, -42.73], RJ: [-22.25, -42.66], RN: [-5.81, -36.59],
  RS: [-30.03, -53.23], RO: [-10.83, -63.34], RR: [1.99, -61.33], SC: [-27.33, -50.22],
  SP: [-22.26, -48.64], SE: [-10.57, -37.45], TO: [-9.46, -48.26]
};

function getHeatColor(value, max) {
  if (max === 0) return '#94a3b8';
  const ratio = value / max;
  if (ratio < 0.2) return '#bfdbfe'; // azul claro
  if (ratio < 0.4) return '#60a5fa'; // azul
  if (ratio < 0.6) return '#f59e0b'; // amarelo
  if (ratio < 0.8) return '#f97316'; // laranja
  return '#ef4444'; // vermelho
}

export default function MapaAgregados({ clients, evaluations }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [isLoading, setIsLoading] = useState(true);
  const [metric, setMetric] = useState('pdvs'); // pdvs | avaliacoes | score_medio | freq_visita

  // Calcular dados agregados por estado
  const aggregatedData = useMemo(() => {
    const byState = {};

    clients.forEach(c => {
      if (!c.state) return;
      if (!byState[c.state]) byState[c.state] = { pdvs: 0, avaliacoes: 0, scores: [], canais: {}, frequencias: {} };
      byState[c.state].pdvs++;
      if (c.channel) byState[c.state].canais[c.channel] = (byState[c.state].canais[c.channel] || 0) + 1;
      if (c.frequenciaVisita) byState[c.state].frequencias[c.frequenciaVisita] = (byState[c.state].frequencias[c.frequenciaVisita] || 0) + 1;
    });

    evaluations.forEach(e => {
      if (!e.state) return;
      if (!byState[e.state]) byState[e.state] = { pdvs: 0, avaliacoes: 0, scores: [], canais: {}, frequencias: {} };
      byState[e.state].avaliacoes++;
      if (e.score != null) byState[e.state].scores.push(e.score);
    });

    return Object.entries(byState).map(([state, data]) => ({
      state,
      pdvs: data.pdvs,
      avaliacoes: data.avaliacoes,
      score_medio: data.scores.length ? (data.scores.reduce((a, b) => a + b, 0) / data.scores.length).toFixed(1) : null,
      top_canal: Object.entries(data.canais).sort((a, b) => b[1] - a[1])[0]?.[0] || '-',
      freq_visita: data.frequencias,
      coords: STATE_COORDS[state]
    })).filter(d => d.coords);
  }, [clients, evaluations]);

  const metricValues = useMemo(() => {
    return aggregatedData.map(d => {
      if (metric === 'pdvs') return d.pdvs;
      if (metric === 'avaliacoes') return d.avaliacoes;
      if (metric === 'score_medio') return parseFloat(d.score_medio) || 0;
      return d.pdvs;
    });
  }, [aggregatedData, metric]);

  const maxValue = useMemo(() => Math.max(...metricValues, 1), [metricValues]);

  // Inicializar mapa
  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then(L => {
      if (cancelled || !mapRef.current || mapInstanceRef.current) return;
      const map = L.map(mapRef.current, { center: [-14, -51], zoom: 4, zoomControl: true });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors', maxZoom: 19
      }).addTo(map);
      mapInstanceRef.current = map;
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
      if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }
    };
  }, []);

  // Atualizar marcadores quando dados ou métrica mudam
  useEffect(() => {
    if (isLoading || !mapInstanceRef.current || !window.L) return;
    const L = window.L;
    const map = mapInstanceRef.current;

    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];

    aggregatedData.forEach((data, i) => {
      const value = metricValues[i];
      const color = getHeatColor(value, maxValue);
      const size = Math.max(36, Math.min(90, 36 + (value / maxValue) * 54));

      const label = metric === 'score_medio' ? (data.score_medio || '-') : value;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 2}" fill="${color}" fill-opacity="0.85" stroke="white" stroke-width="2.5"/>
        <text x="${size/2}" y="${size/2 - 4}" text-anchor="middle" fill="white" font-size="${size < 50 ? 10 : 13}" font-weight="bold" font-family="sans-serif">${data.state}</text>
        <text x="${size/2}" y="${size/2 + 9}" text-anchor="middle" fill="white" font-size="${size < 50 ? 9 : 11}" font-family="sans-serif">${label}${metric === 'score_medio' && data.score_medio ? 'pts' : ''}</text>
      </svg>`;

      const icon = L.icon({
        iconUrl: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -(size / 2)]
      });

      const topCanal = data.top_canal;
      const freqEntries = Object.entries(data.freq_visita || {}).sort((a, b) => b[1] - a[1]);

      const marker = L.marker(data.coords, { icon }).addTo(map);
      marker.bindPopup(`
        <div style="font-family:sans-serif;min-width:180px;padding:8px">
          <div style="font-size:16px;font-weight:700;color:#1e293b;margin-bottom:6px">Estado: ${data.state}</div>
          <div style="font-size:12px;color:#475569;margin-bottom:3px">🏪 PDVs: <strong>${data.pdvs}</strong></div>
          <div style="font-size:12px;color:#475569;margin-bottom:3px">📋 Avaliações: <strong>${data.avaliacoes}</strong></div>
          <div style="font-size:12px;color:#475569;margin-bottom:3px">⭐ Score médio: <strong>${data.score_medio || 'N/A'}</strong></div>
          <div style="font-size:12px;color:#475569;margin-bottom:3px">📡 Canal top: <strong>${topCanal}</strong></div>
          ${freqEntries.length ? `<div style="font-size:11px;color:#64748b;margin-top:6px;border-top:1px solid #e2e8f0;padding-top:5px">Frequências: ${freqEntries.map(([f, n]) => `${f} (${n})`).join(', ')}</div>` : ''}
        </div>
      `);
      markersRef.current.push(marker);
    });
  }, [aggregatedData, metricValues, maxValue, metric, isLoading]);

  const metricLabels = {
    pdvs: 'Qtd. PDVs',
    avaliacoes: 'Qtd. Avaliações',
    score_medio: 'Score Médio'
  };

  const topStates = useMemo(() => {
    return [...aggregatedData]
      .map((d, i) => ({ ...d, value: metricValues[i] }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [aggregatedData, metricValues]);

  return (
    <div className="flex h-full">
      {/* Mapa */}
      <div className="flex-1 relative">
        <div ref={mapRef} className="h-full w-full" />
        {isLoading && (
          <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
            <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
          </div>
        )}

        {/* Controle de métrica sobreposto */}
        {!isLoading && (
          <div className="absolute top-4 left-4 z-[999] bg-white/95 backdrop-blur-sm rounded-xl shadow-lg p-3 w-52">
            <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5 text-purple-600" /> Métrica exibida
            </p>
            <Select value={metric} onValueChange={setMetric}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pdvs">Quantidade de PDVs</SelectItem>
                <SelectItem value="avaliacoes">Quantidade de Avaliações</SelectItem>
                <SelectItem value="score_medio">Score Médio</SelectItem>
              </SelectContent>
            </Select>

            {/* Legenda de intensidade */}
            <div className="mt-3">
              <p className="text-[10px] text-slate-500 mb-1">Intensidade</p>
              <div className="flex gap-0.5 h-3 rounded overflow-hidden">
                {['#bfdbfe','#60a5fa','#f59e0b','#f97316','#ef4444'].map(c => (
                  <div key={c} className="flex-1" style={{ backgroundColor: c }} />
                ))}
              </div>
              <div className="flex justify-between text-[9px] text-slate-400 mt-0.5">
                <span>Menor</span><span>Maior</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Painel lateral de ranking */}
      {!isLoading && (
        <div className="w-[220px] border-l bg-white flex flex-col flex-shrink-0">
          <div className="px-3 py-2.5 border-b bg-slate-50">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-purple-600" /> Top Estados
            </p>
            <p className="text-[11px] text-slate-400">{metricLabels[metric]}</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {topStates.map((d, i) => (
              <div key={d.state} className="flex items-center justify-between px-3 py-2.5 border-b border-slate-50 hover:bg-slate-50">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${i === 0 ? 'bg-yellow-100 text-yellow-700' : i === 1 ? 'bg-slate-100 text-slate-600' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-500'}`}>
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-700">{d.state}</p>
                    <p className="text-[10px] text-slate-400">{d.pdvs} PDVs · {d.avaliacoes} aval.</p>
                  </div>
                </div>
                <Badge className="bg-purple-100 text-purple-700 text-[10px] px-1.5">
                  {metric === 'score_medio' ? `${d.score_medio || '-'}pts` : d.value}
                </Badge>
              </div>
            ))}
          </div>

          {/* Totais globais */}
          <div className="px-3 py-3 border-t bg-slate-50 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3" />Total PDVs</span>
              <span className="font-bold text-slate-700">{aggregatedData.reduce((s, d) => s + d.pdvs, 0)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1"><Star className="w-3 h-3" />Total Aval.</span>
              <span className="font-bold text-slate-700">{aggregatedData.reduce((s, d) => s + d.avaliacoes, 0)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Estados com dados</span>
              <span className="font-bold text-slate-700">{aggregatedData.length}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}