import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const SummaryCard = ({ title, value, subtitle, icon, iconBgColor, onClick, className }) => {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      className={cn("cursor-pointer", className)}
      onClick={onClick}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <Card className="h-full bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow rounded-2xl">
        <CardContent className="p-5 h-full flex flex-col">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-slate-600 mb-1">{title}</h3>
              <div className="text-2xl md:text-3xl font-bold text-slate-900">{value}</div>
              {subtitle && (
                <p className="text-xs text-slate-500 mt-2">{subtitle}</p>
              )}
            </div>
            {icon && (
              <div className={cn("flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ml-3", iconBgColor)}>
                {icon}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default SummaryCard;