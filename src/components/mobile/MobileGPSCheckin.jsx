import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  Navigation, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle,
  RefreshCw,
  Clock,
  Compass
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

const GPS_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error'
};

export default function MobileGPSCheckin({
  clientLocation = null, // { latitude, longitude }
  toleranceRadius = 100, // metros
  onCheckinSuccess,
  onCheckinError,
  onLocationUpdate,
  autoStart = false,
  showDistanceInfo = true
}) {
  const [gpsState, setGpsState] = useState(GPS_STATES.IDLE);
  const [userLocation, setUserLocation] = useState(null);
  const [distance, setDistance] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [timestamp, setTimestamp] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [watchId, setWatchId] = useState(null);

  // Calcular distância entre dois pontos (Haversine)
  const calculateDistance = useCallback((lat1, lon1, lat2, lon2) => {
    const R = 6371e3; // metros
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }, []);

  // Processar posição obtida
  const processPosition = useCallback((position) => {
    const { latitude, longitude, accuracy: acc } = position.coords;
    
    setUserLocation({ latitude, longitude });
    setAccuracy(Math.round(acc));
    setTimestamp(new Date());
    setGpsState(GPS_STATES.SUCCESS);
    setErrorMessage(null);

    if (onLocationUpdate) {
      onLocationUpdate({ latitude, longitude, accuracy: acc });
    }

    // Calcular distância se temos localização do cliente
    if (clientLocation?.latitude && clientLocation?.longitude) {
      const dist = calculateDistance(
        latitude, longitude,
        clientLocation.latitude, clientLocation.longitude
      );
      setDistance(Math.round(dist));

      // Verificar se está dentro do raio
      if (dist <= toleranceRadius) {
        if (onCheckinSuccess) {
          onCheckinSuccess({
            userLocation: { latitude, longitude },
            distance: dist,
            accuracy: acc,
            timestamp: new Date().toISOString()
          });
        }
      }
    }
  }, [clientLocation, toleranceRadius, calculateDistance, onCheckinSuccess, onLocationUpdate]);

  // Tratar erros de GPS
  const handleError = useCallback((error) => {
    setGpsState(GPS_STATES.ERROR);
    
    let message = 'Erro ao obter localização';
    switch (error.code) {
      case 1:
        message = 'Permissão de localização negada. Ative nas configurações do navegador.';
        break;
      case 2:
        message = 'GPS não disponível. Verifique se está ativado no dispositivo.';
        break;
      case 3:
        message = 'Tempo limite excedido. Tente novamente em local aberto.';
        break;
    }
    
    setErrorMessage(message);
    
    if (onCheckinError) {
      onCheckinError({ code: error.code, message });
    }
  }, [onCheckinError]);

  // Verificar e solicitar permissão de localização
  const checkAndRequestPermission = useCallback(async () => {
    // Verificar se a Permissions API está disponível
    if (navigator.permissions && navigator.permissions.query) {
      try {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        
        if (result.state === 'denied') {
          setErrorMessage('Permissão de localização bloqueada. Acesse as configurações do navegador para habilitar.');
          setGpsState(GPS_STATES.ERROR);
          return false;
        }
        
        // Se for 'prompt', o navegador vai mostrar o popup automaticamente
        return true;
      } catch (e) {
        // Permissions API não suportada, continuar normalmente
        return true;
      }
    }
    return true;
  }, []);

  // Obter localização única
  const getLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setErrorMessage('Geolocalização não suportada pelo dispositivo.');
      setGpsState(GPS_STATES.ERROR);
      return;
    }

    setGpsState(GPS_STATES.LOADING);
    setErrorMessage(null);

    // Verificar permissão primeiro
    const canProceed = await checkAndRequestPermission();
    if (!canProceed) return;

    // Solicitar localização - isso deve disparar o popup de permissão se necessário
    navigator.geolocation.getCurrentPosition(
      processPosition,
      handleError,
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0 // Forçar nova leitura para garantir que o popup apareça
      }
    );
  }, [processPosition, handleError, checkAndRequestPermission]);

  // Monitorar localização continuamente
  const startWatching = useCallback(() => {
    if (!navigator.geolocation) return;

    setGpsState(GPS_STATES.LOADING);
    
    const id = navigator.geolocation.watchPosition(
      processPosition,
      handleError,
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 10000
      }
    );
    
    setWatchId(id);
  }, [processPosition, handleError]);

  // Parar monitoramento
  const stopWatching = useCallback(() => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
  }, [watchId]);

  // Auto-start
  useEffect(() => {
    if (autoStart) {
      getLocation();
    }
    
    return () => stopWatching();
  }, [autoStart]);

  // Verificar se está dentro do raio
  const isWithinRadius = distance !== null && distance <= toleranceRadius;

  // Status visual
  const getStatusConfig = () => {
    switch (gpsState) {
      case GPS_STATES.LOADING:
        return {
          icon: <Loader2 className="w-6 h-6 animate-spin" />,
          color: 'text-blue-500',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
          label: 'Obtendo localização...'
        };
      case GPS_STATES.SUCCESS:
        if (isWithinRadius) {
          return {
            icon: <CheckCircle2 className="w-6 h-6" />,
            color: 'text-green-500',
            bgColor: 'bg-green-50',
            borderColor: 'border-green-200',
            label: 'Localização confirmada!'
          };
        }
        return {
          icon: <AlertTriangle className="w-6 h-6" />,
          color: 'text-amber-500',
          bgColor: 'bg-amber-50',
          borderColor: 'border-amber-200',
          label: 'Fora do raio permitido'
        };
      case GPS_STATES.ERROR:
        return {
          icon: <AlertTriangle className="w-6 h-6" />,
          color: 'text-red-500',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          label: 'Erro de localização'
        };
      default:
        return {
          icon: <MapPin className="w-6 h-6" />,
          color: 'text-slate-500',
          bgColor: 'bg-slate-50',
          borderColor: 'border-slate-200',
          label: 'Aguardando GPS'
        };
    }
  };

  const status = getStatusConfig();

  return (
    <Card className={`border-2 ${status.borderColor} ${status.bgColor} transition-all duration-300`}>
      <CardContent className="p-4">
        {/* Status principal */}
        <div className="flex items-center gap-3 mb-4">
          <div className={`${status.color}`}>
            {status.icon}
          </div>
          <div className="flex-1">
            <p className={`font-semibold ${status.color}`}>{status.label}</p>
            {timestamp && gpsState === GPS_STATES.SUCCESS && (
              <p className="text-xs text-slate-600">
                {format(timestamp, "HH:mm:ss", { locale: ptBR })}
              </p>
            )}
          </div>
          
          {gpsState === GPS_STATES.SUCCESS && (
            <Badge 
              variant="outline" 
              className={isWithinRadius ? 'bg-green-100 text-green-700 border-green-300' : 'bg-amber-100 text-amber-700 border-amber-300'}
            >
              {isWithinRadius ? 'OK' : 'Fora do raio'}
            </Badge>
          )}
        </div>

        {/* Informações de distância */}
        {showDistanceInfo && gpsState === GPS_STATES.SUCCESS && distance !== null && (
          <div className="grid grid-cols-3 gap-2 mb-4 text-center">
            <div className="bg-white/60 rounded-lg p-2">
              <Navigation className="w-4 h-4 mx-auto mb-1 text-blue-500" />
              <p className="text-lg font-bold text-slate-800">{distance}m</p>
              <p className="text-xs text-slate-600">Distância</p>
            </div>
            <div className="bg-white/60 rounded-lg p-2">
              <Compass className="w-4 h-4 mx-auto mb-1 text-purple-500" />
              <p className="text-lg font-bold text-slate-800">±{accuracy}m</p>
              <p className="text-xs text-slate-600">Precisão</p>
            </div>
            <div className="bg-white/60 rounded-lg p-2">
              <MapPin className="w-4 h-4 mx-auto mb-1 text-green-500" />
              <p className="text-lg font-bold text-slate-800">{toleranceRadius}m</p>
              <p className="text-xs text-slate-600">Raio máx.</p>
            </div>
          </div>
        )}

        {/* Mensagem de erro */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-red-100 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{errorMessage}</p>
          </div>
        )}

        {/* Botões de ação */}
        <div className="flex gap-2">
          <Button
            onClick={getLocation}
            disabled={gpsState === GPS_STATES.LOADING}
            className={`flex-1 h-12 ${
              gpsState === GPS_STATES.SUCCESS && isWithinRadius
                ? 'bg-green-600 hover:bg-green-700'
                : 'bg-purple-600 hover:bg-purple-700'
            }`}
          >
            {gpsState === GPS_STATES.LOADING ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <MapPin className="w-5 h-5 mr-2" />
            )}
            {gpsState === GPS_STATES.IDLE ? 'Obter Localização' : 'Atualizar GPS'}
          </Button>
          
          {gpsState === GPS_STATES.ERROR && (
            <Button
              onClick={getLocation}
              variant="outline"
              className="h-12 px-4"
            >
              <RefreshCw className="w-5 h-5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}