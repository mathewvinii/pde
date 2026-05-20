import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Navigation, CheckCircle2, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Calcula distância em metros entre duas coordenadas (Haversine).
 */
function calcDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * PromoterGPSValidation
 * Props:
 *   client      – Client entity (latitude, longitude)
 *   revenda     – Revenda entity (gpsRequired, gpsToleranceRadius)
 *   onValidated – callback(isValid: boolean)
 */
export default function PromoterGPSValidation({ client, revenda, onValidated }) {
  const [status, setStatus] = useState('idle'); // idle | loading | ok | fail | no_coords | not_required
  const [distance, setDistance] = useState(null);
  const [accuracy, setAccuracy] = useState(null);

  const gpsRequired = revenda?.gpsRequired !== false; // default true
  const toleranceRadius = revenda?.gpsToleranceRadius || 100;
  const hasCoords = client?.latitude && client?.longitude;

  const validate = useCallback(() => {
    // Se GPS não é obrigatório pela revenda
    if (!gpsRequired) {
      setStatus('not_required');
      onValidated(true);
      return;
    }

    // Se cliente não tem coordenadas
    if (!hasCoords) {
      setStatus('no_coords');
      onValidated(true);
      return;
    }

    setStatus('loading');

    if (!navigator.geolocation) {
      setStatus('fail');
      onValidated(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = calcDistance(
          pos.coords.latitude,
          pos.coords.longitude,
          client.latitude,
          client.longitude
        );
        setDistance(Math.round(dist));
        setAccuracy(Math.round(pos.coords.accuracy));

        if (dist <= toleranceRadius) {
          setStatus('ok');
          onValidated(true);
        } else {
          setStatus('fail');
          onValidated(false);
        }
      },
      () => {
        setStatus('fail');
        onValidated(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [client, gpsRequired, hasCoords, toleranceRadius, onValidated]);

  useEffect(() => {
    validate();
  }, [toleranceRadius, validate]);

  if (status === 'not_required' || status === 'no_coords') {
    return (
      <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
        <p className="text-xs text-green-700 font-medium">
          {status === 'not_required' ? 'GPS não obrigatório para esta revenda.' : 'Cliente sem coordenadas — liberado automaticamente.'}
        </p>
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
        <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
        <p className="text-xs text-blue-700 font-medium">Verificando sua localização...</p>
      </div>
    );
  }

  if (status === 'ok') {
    return (
      <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
        <div className="flex-1">
          <p className="text-xs text-green-700 font-semibold">GPS validado — você está no local!</p>
          <p className="text-xs text-green-600">
            Distância: {distance}m · Raio: {toleranceRadius}m
            {accuracy && ` · Precisão: ±${accuracy}m`}
          </p>
        </div>
      </div>
    );
  }

  if (status === 'fail') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs text-red-700 font-semibold">Fora do raio permitido</p>
            {distance !== null ? (
              <p className="text-xs text-red-600">
                Você está a {distance}m do cliente. Raio máximo: {toleranceRadius}m.
              </p>
            ) : (
              <p className="text-xs text-red-600">Não foi possível obter sua localização. Verifique as permissões do GPS.</p>
            )}
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={validate}
          className="w-full text-red-600 border-red-300 hover:bg-red-100 h-8 text-xs"
        >
          <RefreshCw className="w-3 h-3 mr-1.5" /> Tentar novamente
        </Button>
      </div>
    );
  }

  return null;
}