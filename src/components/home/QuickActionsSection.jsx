import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function QuickActionsSection({ actions = [] }) {
  if (actions.length === 0) return null;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      className="space-y-4"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      <div className="flex items-center gap-2 px-4">
        <Zap className="w-5 h-5 text-amber-500" />
        <h3 className="font-semibold text-slate-800">Ações Rápidas</h3>
      </div>

      <motion.div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-4">
        {actions.map((action, idx) => (
          <motion.div key={idx} variants={itemVariants}>
            <Link to={action.path || '#'}>
              <Card className="border-slate-200 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h4 className="font-medium text-slate-800 text-sm">{action.title}</h4>
                      <p className="text-xs text-slate-500 mt-1">{action.description}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-blue-500 flex-shrink-0 mt-1" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}