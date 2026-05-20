import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { X, Loader2, Navigation, Store } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Fix default leaflet icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userIcon = L.divIcon({
  className: '',
  html: `<div style="width:20px;height:20px;background:#6d28d9;border:3px solid white;border-radius:50%;box-shadow:0 0 0 3px rgba(109,40,217,0.3)"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const clientIcon = L.divIcon({
  className: '',
  html: `<div style="width:16px;height:16px;background:#f59e0b;border:2px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const clientNearbyIcon = L.divIcon({
  className: '',
  html: `<div style="width:22px;height:22px;background:#10b981;border:3px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(16,185,129,0.5)"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function FlyTo({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, 15, { duration: 1 });
  }, [center, map]);
  return null;
}

const NEARBY_RADIUS_KM = 2;

function calcDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function NearbyClientsMap({ clients, onSelectClient, onClose, formTitle }) {
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(true);
  const [locError, setLocError] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setLocError('Não foi possível obter sua localização.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const clientsWithCoords = clients.filter(c => c.latitude && c.longitude);

  const nearbyClients = userLocation
    ? clientsWithCoords.filter(c => calcDistance(userLocation.lat, userLocation.lng, c.latitude, c.longitude) <= NEARBY_RADIUS_KM)
    : [];

  const mapCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : clientsWithCoords.length > 0
      ? [clientsWithCoords[0].latitude, clientsWithCoords[0].longitude]
      : [-15.7801, -47.9292];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 md:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden"
        style={{ height: nearbyClients.length > 0 ? '92vh' : '85vh', maxHeight: nearbyClients.length > 0 ? '780px' : '680px' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-purple-600 to-indigo-700 text-white rounded-t-2xl flex-shrink-0">
          <div>
            <p className="font-bold text-sm">Clientes Próximos</p>
            <p className="text-xs text-purple-200 mt-0.5 truncate max-w-xs">{formTitle}</p>
          </div>
          <button onClick={onClose} aria-label="Fechar mapa" className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 px-4 py-2 bg-slate-50 border-b border-slate-100 text-xs text-slate-700 flex-shrink-0">
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-violet-600 border-2 border-white shadow-sm" /> Você</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-white shadow-sm" /> Próximo ({nearbyClients.length})</div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-amber-400 border-2 border-white shadow-sm" /> Distante</div>
          <span className="ml-auto text-slate-400">Raio: {NEARBY_RADIUS_KM}km</span>
        </div>

        {/* Map area */}
        <div className="flex-1 relative min-h-0">
          {locating && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white">
              <div className="text-center">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin mx-auto mb-2" />
                <p className="text-sm text-slate-500">Obtendo sua localização...</p>
              </div>
            </div>
          )}
          {locError && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white px-6">
              <div className="text-center">
                <Navigation className="w-8 h-8 text-red-400 mx-auto mb-2" />
                <p className="text-sm text-red-500 mb-1">{locError}</p>
                <p className="text-xs text-slate-400">Todos os clientes com GPS serão exibidos no mapa.</p>
              </div>
            </div>
          )}
          {!locating && (
            <MapContainer
              center={mapCenter}
              zoom={14}
              style={{ width: '100%', height: '100%' }}
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {userLocation && <FlyTo center={[userLocation.lat, userLocation.lng]} />}
              {userLocation && (
                <>
                  <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                    <Popup>
                      <div className="text-xs font-medium text-purple-700">📍 Você está aqui</div>
                    </Popup>
                  </Marker>
                  <Circle
                    center={[userLocation.lat, userLocation.lng]}
                    radius={NEARBY_RADIUS_KM * 1000}
                    pathOptions={{ color: '#6d28d9', fillColor: '#6d28d9', fillOpacity: 0.06, weight: 1.5, dashArray: '5,5' }}
                  />
                </>
              )}
              {clientsWithCoords.map(client => {
                const isNearby = nearbyClients.some(c => c.id === client.id);
                const dist = userLocation
                  ? calcDistance(userLocation.lat, userLocation.lng, client.latitude, client.longitude)
                  : null;
                return (
                  <Marker
                    key={client.id}
                    position={[client.latitude, client.longitude]}
                    icon={isNearby ? clientNearbyIcon : clientIcon}
                    eventHandlers={{ click: () => setSelectedMarker(client) }}
                  >
                    <Popup>
                      <div className="text-xs min-w-[160px]">
                        <p className="font-bold text-slate-800 mb-1">{client.fantasyName}</p>
                        <p className="text-slate-600 mb-0.5">{client.channel} · {client.resaleName}</p>
                        {dist !== null && (
                          <p className={`font-medium mb-2 ${isNearby ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist.toFixed(1)}km`} de distância
                          </p>
                        )}
                        <button
                          onClick={() => { onSelectClient(client); onClose(); }}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors"
                        >
                          Responder formulário
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex-shrink-0">
          {nearbyClients.length > 0 ? (
            <p className="text-xs text-emerald-700 font-medium">
              ✅ {nearbyClients.length} cliente(s) dentro do raio de {NEARBY_RADIUS_KM}km.
            </p>
          ) : (
            <p className="text-xs text-slate-500">
            {userLocation ? `Nenhum cliente encontrado no raio de ${NEARBY_RADIUS_KM}km.` : 'Clique em qualquer ponto do mapa para selecionar o cliente.'}
            </p>
          )}
        </div>

        {/* Lista de clientes próximos */}
        {nearbyClients.length > 0 && (
          <div className="flex-shrink-0 border-t border-slate-100 bg-white" style={{ maxHeight: '220px', overflowY: 'auto' }}>
            <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-100">
              <p className="text-xs font-semibold text-emerald-700">📍 {nearbyClients.length} cliente(s) próximo(s) — toque para responder o formulário</p>
            </div>
            <div className="divide-y divide-slate-100">
              {nearbyClients
                .map(c => ({
                  ...c,
                  dist: userLocation ? calcDistance(userLocation.lat, userLocation.lng, c.latitude, c.longitude) : 0
                }))
                .sort((a, b) => a.dist - b.dist)
                .map(client => (
                  <div key={client.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 active:bg-slate-100 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <Store className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{client.fantasyName}</p>
                      <p className="text-xs text-slate-500 truncate">{client.channel} · {client.resaleName}</p>
                      <p className="text-xs font-medium text-emerald-600">
                        {client.dist < 1 ? `${Math.round(client.dist * 1000)}m` : `${client.dist.toFixed(1)}km`} de distância
                      </p>
                    </div>
                    <button
                      onClick={() => { onSelectClient(client); onClose(); }}
                      className="flex-shrink-0 bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white text-xs font-semibold py-1.5 px-3 rounded-xl transition-colors"
                    >
                      Responder
                    </button>
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}