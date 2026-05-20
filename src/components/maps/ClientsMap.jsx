import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

const diaVisitaColors = {
  'segunda': '#ef4444',
  'terca': '#f59e0b',
  'quarta': '#10b981',
  'quinta': '#3b82f6',
  'sexta': '#8b5cf6',
  'sabado': '#ec4899',
  'domingo': '#06b6d4'
};

const priorityColors = {
  'Diamante': '#8b5cf6',
  'Ouro': '#f59e0b',
  'Prata': '#94a3b8',
  'Bronze': '#d97706',
  'default': '#6366f1'
};

function getClientColor(client, groupByDay) {
  if (groupByDay && client.diaVisita) {
    return diaVisitaColors[client.diaVisita] || priorityColors.default;
  }
  return priorityColors[client.prioritizationMatrix] || priorityColors.default;
}

function createCircleIcon(color, label, size = 28) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 2}" fill="${color}" stroke="white" stroke-width="2.5"/>
    ${label ? `<text x="${size/2}" y="${size/2 + 4}" text-anchor="middle" fill="white" font-size="${size < 32 ? 10 : 12}" font-weight="bold" font-family="sans-serif">${label}</text>` : ''}
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createStartIcon(color, size = 32) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size + 8}" viewBox="0 0 ${size} ${size + 8}">
    <polygon points="${size/2},2 ${size-4},${size/2} ${size/2},${size+6} 4,${size/2}" fill="${color}" stroke="white" stroke-width="2.5"/>
    <text x="${size/2}" y="${size/2 + 4}" text-anchor="middle" fill="white" font-size="10" font-weight="bold" font-family="sans-serif">S</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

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
      const check = setInterval(() => {
        if (window.L) { clearInterval(check); resolve(window.L); }
      }, 100);
    }
  });
}

// Busca rota real por rodovias via OSRM
async function fetchOsrmRoute(points) {
  if (points.length < 2) return null;
  try {
    const coords = points.map(p => `${p[1]},${p[0]}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === 'Ok' && data.routes?.[0]) {
      return data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    }
  } catch (e) {
    console.warn('OSRM error:', e);
  }
  return null;
}

export default function ClientsMap({
  clients = [],
  selectedClients = [],
  onClientSelect,
  onNavigate,
  optimizedRoute = [],
  userLocation = null,
  groupByDay = false,
  jornadas = [],
  vendedores = []
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const routeLayersRef = useRef([]);
  const startMarkersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  const validClients = useMemo(() => clients.filter(c => {
    const lat = parseFloat(c.latitude);
    const lng = parseFloat(c.longitude);
    return !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
  }), [clients]);

  const selectedIds = useMemo(() => new Set(selectedClients.map(c => c.id)), [selectedClients]);

  const openNavigation = useCallback((client, app = 'google') => {
    const lat = parseFloat(client.latitude);
    const lng = parseFloat(client.longitude);
    const url = app === 'waze'
      ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`
      : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    window.open(url, '_blank');
    if (onNavigate) onNavigate(client, app);
  }, [onNavigate]);

  // Inicializar mapa uma única vez
  useEffect(() => {
    let cancelled = false;

    loadLeaflet().then((L) => {
      if (cancelled || !mapRef.current || mapInstanceRef.current) return;

      const center = userLocation
        ? [userLocation.lat, userLocation.lng]
        : validClients.length > 0
          ? [
              validClients.reduce((s, c) => s + parseFloat(c.latitude), 0) / validClients.length,
              validClients.reduce((s, c) => s + parseFloat(c.longitude), 0) / validClients.length
            ]
          : [-15.7801, -47.9292];

      const map = L.map(mapRef.current, { center, zoom: 12, zoomControl: true });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Atualizar marcadores
  useEffect(() => {
    if (isLoading || !mapInstanceRef.current || !window.L) return;
    const L = window.L;
    const map = mapInstanceRef.current;

    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];

    validClients.forEach((client) => {
      const lat = parseFloat(client.latitude);
      const lng = parseFloat(client.longitude);
      const isSelected = selectedIds.has(client.id);
      const color = isSelected ? '#10b981' : getClientColor(client, groupByDay);
      const routeIndex = optimizedRoute.findIndex(c => c.id === client.id);
      const label = isSelected && routeIndex >= 0 ? String(routeIndex + 1) : null;
      const size = isSelected ? 32 : 26;

      const icon = L.icon({
        iconUrl: createCircleIcon(color, label, size),
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -(size / 2)],
      });

      const marker = L.marker([lat, lng], { icon });

      marker.bindPopup(`
        <div style="padding:8px;min-width:200px;font-family:sans-serif">
          <div style="font-weight:700;font-size:13px;color:#1e293b;margin-bottom:4px">
            ${client.fantasyName || client.companyName}
          </div>
          ${client.codeERP ? `<div style="font-size:11px;color:#64748b;margin-bottom:3px">Cód: ${client.codeERP}</div>` : ''}
          ${client.address ? `<div style="font-size:11px;color:#475569;margin-bottom:6px">${client.address}, ${client.city} - ${client.state}</div>` : ''}
          ${client.channel ? `<div style="font-size:11px;color:#8b5cf6;font-weight:600;margin-bottom:6px">${client.channel}</div>` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${onClientSelect ? `
              <button id="sel_${client.id}" style="
                padding:4px 10px;border-radius:6px;font-size:11px;font-weight:600;cursor:pointer;border:none;
                background:${isSelected ? '#10b981' : '#8b5cf6'};color:#fff
              ">${isSelected ? '✓ Selecionado' : '+ Rota'}</button>
            ` : ''}
            <button id="nav_google_${client.id}" style="
              padding:4px 10px;border-radius:6px;font-size:11px;cursor:pointer;
              background:#eff6ff;border:1px solid #bfdbfe;color:#2563eb
            ">Maps</button>
            <button id="nav_waze_${client.id}" style="
              padding:4px 10px;border-radius:6px;font-size:11px;cursor:pointer;
              background:#ecfeff;border:1px solid #a5f3fc;color:#0891b2
            ">Waze</button>
          </div>
        </div>
      `);

      marker.on('popupopen', () => {
        const selBtn = document.getElementById(`sel_${client.id}`);
        const navGoogle = document.getElementById(`nav_google_${client.id}`);
        const navWaze = document.getElementById(`nav_waze_${client.id}`);
        if (selBtn && onClientSelect) selBtn.onclick = () => { onClientSelect(client); marker.closePopup(); };
        if (navGoogle) navGoogle.onclick = () => openNavigation(client, 'google');
        if (navWaze) navWaze.onclick = () => openNavigation(client, 'waze');
      });

      marker.addTo(map);
      markersRef.current.push(marker);
    });

    if (validClients.length > 0) {
      const points = validClients.map(c => [parseFloat(c.latitude), parseFloat(c.longitude)]);
      if (userLocation) points.push([userLocation.lat, userLocation.lng]);
      map.fitBounds(points, { padding: [40, 40] });
    }
  }, [validClients, selectedIds, optimizedRoute, groupByDay, onClientSelect, openNavigation, isLoading]);

  // Marcador do usuário
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L || !userLocation) return;
    const L = window.L;
    const map = mapInstanceRef.current;

    if (userMarkerRef.current) map.removeLayer(userMarkerRef.current);

    const userIcon = L.icon({
      iconUrl: createCircleIcon('#3b82f6', null, 20),
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 })
      .bindTooltip('Sua localização', { permanent: false })
      .addTo(map);
  }, [userLocation, isLoading]);

  // Rotas por rodovias: agrupadas por vendedor+dia usando jornadas como ponto de partida
  useEffect(() => {
    if (isLoading || !mapInstanceRef.current || !window.L) return;
    const L = window.L;
    const map = mapInstanceRef.current;

    // Limpar rotas e marcadores de início anteriores
    routeLayersRef.current.forEach(l => map.removeLayer(l));
    routeLayersRef.current = [];
    startMarkersRef.current.forEach(m => map.removeLayer(m));
    startMarkersRef.current = [];

    // Agrupar clientes por vendedor+dia
    const groups = {};
    validClients.forEach(c => {
      if (!c.salespersonUserId || !c.diaVisita) return;
      const key = `${c.salespersonUserId}_${c.diaVisita}`;
      if (!groups[key]) groups[key] = { clients: [], vendedorId: c.salespersonUserId, dia: c.diaVisita, color: diaVisitaColors[c.diaVisita] || '#6366f1' };
      groups[key].clients.push(c);
    });

    // Para cada grupo, buscar jornada para ponto de partida e desenhar rota OSRM
    Object.values(groups).forEach(async (group) => {
      const { clients: groupClients, vendedorId, dia, color } = group;
      if (groupClients.length < 1) return;

      // Encontrar jornada do vendedor para este dia
      const jornada = jornadas.find(j =>
        j.salespersonUserId === vendedorId &&
        j[`${dia}_ativo`] !== false &&
        (j.diaInicio === dia || j.diasAtivos?.includes(dia) || true)
      );

      // Pontos: ponto de partida (jornada) + clientes (ordenados por sequência mais próxima)
      let points = [];

      if (jornada && jornada.latitudeInicio && jornada.longitudeInicio) {
        points.push([parseFloat(jornada.latitudeInicio), parseFloat(jornada.longitudeInicio)]);
      }

      // Ordenar clientes por proximidade (nearest neighbor simples)
      const remaining = [...groupClients];
      let current = points.length > 0 ? points[0] : [parseFloat(remaining[0].latitude), parseFloat(remaining[0].longitude)];
      const ordered = [];
      while (remaining.length > 0) {
        let minDist = Infinity, minIdx = 0;
        remaining.forEach((c, i) => {
          const lat = parseFloat(c.latitude), lng = parseFloat(c.longitude);
          const d = Math.pow(lat - current[0], 2) + Math.pow(lng - current[1], 2);
          if (d < minDist) { minDist = d; minIdx = i; }
        });
        const next = remaining.splice(minIdx, 1)[0];
        ordered.push(next);
        current = [parseFloat(next.latitude), parseFloat(next.longitude)];
      }

      ordered.forEach(c => points.push([parseFloat(c.latitude), parseFloat(c.longitude)]));

      if (points.length < 2) return;

      // Marcador de ponto de partida
      if (jornada && jornada.latitudeInicio && jornada.longitudeInicio) {
        const startIcon = L.icon({
          iconUrl: createStartIcon(color, 32),
          iconSize: [32, 40],
          iconAnchor: [16, 20],
        });
        const startMarker = L.marker(points[0], { icon: startIcon, zIndexOffset: 900 })
          .bindTooltip(`Saída: ${jornada.salespersonName || 'Vendedor'} (${dia})`, { permanent: false });
        startMarker.addTo(map);
        startMarkersRef.current.push(startMarker);
      }

      // Buscar rota OSRM
      const routeCoords = await fetchOsrmRoute(points);
      if (!mapInstanceRef.current) return; // componente desmontado

      const linePoints = routeCoords || points;
      const routeLine = L.polyline(linePoints, {
        color,
        weight: 4,
        opacity: 0.75,
      }).addTo(map);
      routeLayersRef.current.push(routeLine);

      // Setas de direção na rota
      if (linePoints.length >= 2) {
        const midIdx = Math.floor(linePoints.length / 2);
        const p1 = linePoints[midIdx - 1] || linePoints[0];
        const p2 = linePoints[midIdx];
        const angle = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180 / Math.PI;
        const arrowSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">
          <polygon points="10,1 19,18 10,14 1,18" fill="${color}" stroke="white" stroke-width="1.5" transform="rotate(${angle + 90},10,10)"/>
        </svg>`;
        const arrowIcon = L.icon({
          iconUrl: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(arrowSvg)}`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        const arrowMarker = L.marker(linePoints[midIdx], { icon: arrowIcon, interactive: false, zIndexOffset: 800 });
        arrowMarker.addTo(map);
        routeLayersRef.current.push(arrowMarker);
      }
    });
  }, [validClients, jornadas, isLoading]);

  // Rota da aba Otimizar (linha pontilhada)
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;
    // Esta lógica só se aplica quando há selectedClients explícitos sem groupByDay
    if (groupByDay) return;
    const L = window.L;
    const map = mapInstanceRef.current;

    routeLayersRef.current.forEach(l => map.removeLayer(l));
    routeLayersRef.current = [];

    if (optimizedRoute.length >= 2) {
      const points = [];
      if (userLocation) points.push([userLocation.lat, userLocation.lng]);
      optimizedRoute.forEach(c => {
        const lat = parseFloat(c.latitude);
        const lng = parseFloat(c.longitude);
        if (!isNaN(lat) && !isNaN(lng)) points.push([lat, lng]);
      });
      if (points.length >= 2) {
        const line = L.polyline(points, { color: '#8b5cf6', weight: 4, opacity: 0.8, dashArray: '8, 6' }).addTo(map);
        routeLayersRef.current.push(line);
      }
    }
  }, [optimizedRoute, userLocation, groupByDay, isLoading]);

  const dayVendorSummary = useMemo(() => {
    if (!groupByDay) return [];
    const summary = {};
    validClients.forEach(client => {
      if (!client.salespersonUserId || !client.diaVisita) return;
      const key = `${client.salespersonUserId}_${client.diaVisita}`;
      if (!summary[key]) {
        summary[key] = { vendedorNome: client.salespersonName || 'Vendedor', dia: client.diaVisita, count: 0 };
      }
      summary[key].count++;
    });
    return Object.values(summary).sort((a, b) => a.vendedorNome.localeCompare(b.vendedorNome));
  }, [validClients, groupByDay]);

  return (
    <div className="relative h-full w-full" style={{ isolation: 'isolate' }}>
      <div ref={mapRef} className="h-full w-full" />

      {isLoading && (
        <div className="absolute inset-0 bg-slate-100 flex items-center justify-center z-10">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin text-purple-600 mx-auto mb-2" />
            <p className="text-slate-600 text-sm">Carregando mapa...</p>
          </div>
        </div>
      )}

      {/* Mensagem flutuante quando não há clientes com geo */}
      {!isLoading && validClients.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-[999]">
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl px-8 py-6 text-center">
            <MapPin className="w-12 h-12 mb-3 text-slate-300 mx-auto" />
            <p className="text-base font-medium text-slate-600">Nenhum cliente com geolocalização</p>
            <p className="text-sm text-slate-400 mt-1">Cadastre coordenadas nos clientes para visualizá-los no mapa</p>
          </div>
        </div>
      )}

      {/* Legenda */}
      {!isLoading && (
        <div className="absolute bottom-4 left-4 z-[999] bg-white/95 backdrop-blur-sm rounded-xl shadow-lg p-3 max-w-[220px]">
          {groupByDay ? (
            <>
              <p className="text-xs font-semibold text-slate-600 mb-2">Dias de Visita</p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                {Object.entries(diaVisitaColors).map(([dia, color]) => (
                  <div key={dia} className="flex items-center gap-1">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                    <span className="text-xs text-slate-600 capitalize">{dia}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold text-slate-600 mb-2">Priorização</p>
              <div className="flex flex-col gap-1">
                {Object.entries(priorityColors).filter(([k]) => k !== 'default').map(([name, color]) => (
                  <div key={name} className="flex items-center gap-1">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                    <span className="text-xs text-slate-600">{name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Resumo por Vendedor */}
      {!isLoading && groupByDay && dayVendorSummary.length > 0 && (
        <div className="absolute top-4 right-4 z-[999] bg-white/95 backdrop-blur-sm rounded-xl shadow-lg p-3 max-w-[220px]">
          <p className="text-xs font-semibold text-slate-700 mb-2">Resumo por Vendedor</p>
          <div className="space-y-1 max-h-[280px] overflow-y-auto">
            {dayVendorSummary.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs bg-slate-50 p-1.5 rounded">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: diaVisitaColors[item.dia] }} />
                  <span className="truncate text-slate-700">{item.vendedorNome}</span>
                  <span className="text-slate-400 flex-shrink-0">· {item.dia}</span>
                </div>
                <span className="ml-1 font-semibold text-slate-600">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info da rota */}
      {!isLoading && optimizedRoute.length >= 2 && !groupByDay && (
        <div className="absolute top-4 left-4 z-[999] bg-white/95 backdrop-blur-sm rounded-xl shadow px-3 py-1.5 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-purple-500" />
          <span className="text-xs font-medium text-slate-700">Rota com {optimizedRoute.length} paradas</span>
        </div>
      )}
    </div>
  );
}