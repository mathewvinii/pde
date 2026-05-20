import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DataQualityIndicator() {
  const [quality, setQuality] = useState({ score: 100, lastSync: null, status: 'synced' });

  useEffect(() => {
    const checkDataQuality = async () => {
      try {
        const lastSync = localStorage.getItem('lastDataSync');
        const now = Date.now();
        const syncTime = lastSync ? parseInt(lastSync) : 0;
        const diffMs = now - syncTime;
        const diffMinutes = Math.floor(diffMs / 60000);

        let score = 100;
        let status = 'synced';

        if (diffMinutes > 60) {
          score = 70;
          status = 'outdated';
        } else if (diffMinutes > 30) {
          score = 85;
          status = 'warning';
        }

        setQuality({
          score,
          lastSync: diffMinutes > 0 ? `${diffMinutes}m atrás` : 'Agora',
          status,
        });
      } catch (err) {
        console.error('Erro ao verificar qualidade dos dados:', err);
      }
    };

    checkDataQuality();
    const interval = setInterval(checkDataQuality, 60000);
    return () => clearInterval(interval);
  }, []);

  const getIcon = () => {
    switch (quality.status) {
      case 'synced':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'outdated':
        return <AlertCircle className="w-4 h-4 text-orange-500" />;
      default:
        return null;
    }
  };

  return (
    <motion.div
      className="px-4 py-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-3"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {getIcon()}
      <div className="flex-1">
        <p className="text-xs text-slate-700 font-medium">Qualidade dos dados</p>
        <p className="text-xs text-slate-500">{quality.lastSync}</p>
      </div>
      <div className="w-12 h-6 bg-slate-200 rounded-full flex items-center justify-end pr-1">
        <motion.div
          className="w-5 h-5 bg-green-500 rounded-full"
          animate={{ x: (quality.score / 100 - 1) * 6 }}
        />
      </div>
    </motion.div>
  );
}