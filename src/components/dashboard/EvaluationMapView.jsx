import React, { useMemo, useEffect, useState } from 'react';
import { MapPin, Store, User, Calendar, Award, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const statusColors = {
  'Aprovada': '#10b981',
  'Pendente': '#f59e0b',
  'Reprovada': '#ef4444',
  'Enviada': '#3b82f6'
};

export default function EvaluationMapView({ evaluations = [] }) {
  const [MapComponents, setMapComponents] = useState(null);
  const [L, setL] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Carregar react-leaflet e leaflet dinamicamente
  useEffect(() => {
    let mounted = true;

    const loadMapDependencies = async () => {
      try {
        const [leaflet, reactLeaflet] = await Promise.all([
          import('leaflet'),
          import('react-leaflet')
        ]);
        
        // Import CSS
        await import('leaflet/dist/leaflet.css');

        if (!mounted) return;

        // Fix para ícones do Leaflet
        delete leaflet.default.Icon.Default.prototype._getIconUrl;
        leaflet.default.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        });

        setL(leaflet.default);
        setMapComponents({
          MapContainer: reactLeaflet.MapContainer,
          TileLayer: reactLeaflet.TileLayer,
          Marker: reactLeaflet.Marker,
          Popup: reactLeaflet.Popup,
          useMap: reactLeaflet.useMap
        });
        setIsLoading(false);
      } catch (error) {
        console.error('Erro ao carregar mapa:', error);
        setIsLoading(false);
      }
    };

    loadMapDependencies();

    return () => {
      mounted = false;
    };
  }, []);

  // Centro padrão do Brasil
  const defaultCenter = [-15.7801, -47.9292];

  // Preparar posições válidas
  const validEvaluations = useMemo(() => {
    return evaluations.filter(e => {
      const lat = parseFloat(e.clientLatitude);
      const lng = parseFloat(e.clientLongitude);
      return !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
    });
  }, [evaluations]);

  const positions = useMemo(() => {
    return validEvaluations.map(e => [
      parseFloat(e.clientLatitude),
      parseFloat(e.clientLongitude)
    ]);
  }, [validEvaluations]);

  // Centro calculado
  const center = useMemo(() => {
    if (positions.length === 0) return defaultCenter;
    const avgLat = positions.reduce((sum, p) => sum + p[0], 0) / positions.length;
    const avgLng = positions.reduce((sum, p) => sum + p[1], 0) / positions.length;
    return [avgLat, avgLng];
  }, [positions]);

  // Ícones customizados por status
  const createCustomIcon = (color) => {
    if (!L) return null;
    return L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="
          background-color: ${color};
          width: 24px;
          height: 24px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid white;
          box-shadow: 0 2px 5px rgba(0,0,0,0.3);
        "></div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 24],
      popupAnchor: [0, -24],
    });
  };

  // MapBounds is rendered inside MapContainer so useMap is always valid here
  const MapBounds = ({ positions: pos, useMapHook }) => {
    const map = useMapHook();
    useEffect(() => {
      if (map && L && pos.length > 0) {
        const bounds = L.latLngBounds(pos);
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    }, [pos, map]);
    return null;
  };

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="w-12 h-12 mb-4 text-purple-600 animate-spin" />
        <p className="text-sm">Carregando mapa...</p>
      </div>
    );
  }

  if (!MapComponents || !L) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-slate-50 text-slate-500">
        <MapPin className="w-16 h-16 mb-4 text-slate-300" />
        <p className="text-lg font-medium">Erro ao carregar o mapa</p>
        <p className="text-sm">Tente recarregar a página</p>
      </div>
    );
  }

  if (validEvaluations.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-slate-50 text-slate-500">
        <MapPin className="w-16 h-16 mb-4 text-slate-300" />
        <p className="text-lg font-medium">Nenhuma avaliação com geolocalização</p>
        <p className="text-sm">Selecione um período com avaliações geolocalizadas</p>
      </div>
    );
  }

  const { MapContainer, TileLayer, Marker, Popup } = MapComponents;

  return (
    <MapContainer 
      center={center} 
      zoom={5} 
      className="h-full w-full"
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      <MapBounds positions={positions} useMapHook={MapComponents.useMap} />

      {validEvaluations.map((evaluation, index) => {
        const lat = parseFloat(evaluation.clientLatitude);
        const lng = parseFloat(evaluation.clientLongitude);
        const color = statusColors[evaluation.status] || '#6b7280';
        const icon = createCustomIcon(color);
        
        const evalDate = parseISO(evaluation.evaluationDate);
        const formattedDate = isValid(evalDate) 
          ? format(evalDate, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
          : 'Data não disponível';

        return (
          <Marker 
            key={evaluation.id || index} 
            position={[lat, lng]}
            icon={icon}
          >
            <Popup className="custom-popup" maxWidth={300}>
              <div className="p-2 min-w-[250px]">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-purple-600" />
                    <span className="font-semibold text-slate-800 text-sm">
                      {evaluation.clientName || 'Cliente'}
                    </span>
                  </div>
                  <Badge 
                    variant="outline" 
                    style={{ 
                      backgroundColor: `${color}20`, 
                      borderColor: color,
                      color: color 
                    }}
                  >
                    {evaluation.status}
                  </Badge>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  {evaluation.evaluatorName && (
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3" />
                      <span>Avaliador: {evaluation.evaluatorName}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3 h-3" />
                    <span>{formattedDate}</span>
                  </div>

                  {evaluation.score !== undefined && (
                    <div className="flex items-center gap-2">
                      <Award className="w-3 h-3" />
                      <span>Pontuação: <strong>{evaluation.score}%</strong></span>
                    </div>
                  )}

                  {evaluation.resaleName && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3 h-3" />
                      <span>Revenda: {evaluation.resaleName}</span>
                    </div>
                  )}

                  {evaluation.channel && (
                    <div className="text-slate-500">
                      Canal: {evaluation.channel}
                    </div>
                  )}
                </div>

                {evaluation.pendingSync && (
                  <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-700">
                    ⚠️ Avaliação pendente de sincronização
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}