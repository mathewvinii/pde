import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function SuccessTransitionScreen({ onComplete }) {
  const [phase, setPhase] = useState('check'); // 'check' | 'message'

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('message'), 800);
    const t2 = setTimeout(() => onComplete(), 3200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-green-500 to-emerald-700"
    >
      {/* Animated check icon */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
        className="relative mb-8"
      >
        {/* Outer ring pulse */}
        <motion.div
          initial={{ scale: 0.6, opacity: 0.6 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 0.6 }}
          className="absolute inset-0 rounded-full bg-white/30"
        />
        {/* Circle background */}
        <div className="w-28 h-28 rounded-full bg-white/20 border-4 border-white flex items-center justify-center shadow-2xl">
          {/* Animated SVG check */}
          <svg viewBox="0 0 52 52" className="w-16 h-16" fill="none">
            <motion.circle
              cx="26" cy="26" r="24"
              stroke="white"
              strokeWidth="2.5"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
            <motion.path
              d="M14 26 L22 34 L38 18"
              stroke="white"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.5, delay: 0.5, ease: 'easeOut' }}
            />
          </svg>
        </div>
      </motion.div>

      {/* Text */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: phase === 'message' ? 1 : 0, y: phase === 'message' ? 0 : 20 }}
        transition={{ duration: 0.5 }}
        className="text-center px-8"
      >
        <p className="text-white font-bold text-2xl tracking-tight mb-2">
          Avaliação Enviada!
        </p>
        <p className="text-white/90 text-lg font-semibold">
          1, 2, 3 Presença!
        </p>
        <p className="text-white/80 text-base mt-1">
          Execução na veia! 💪
        </p>
      </motion.div>

      {/* Bottom subtle loader */}
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: '60%' }}
        transition={{ duration: 3, ease: 'linear' }}
        className="absolute bottom-12 h-1 bg-white/40 rounded-full"
      />
    </motion.div>
  );
}