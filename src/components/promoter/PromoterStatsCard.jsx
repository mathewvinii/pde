import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from 'framer-motion';

const PromoterStatsCard = ({ title, value, icon, trend, color = "text-purple-600" }) => {
  return (
    <Card className="bg-white rounded-lg shadow-lg overflow-hidden border-none">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-6">
        <CardTitle className="text-sm font-medium text-gray-500">{title}</CardTitle>
        <div className={`p-2 rounded-full bg-opacity-20 ${color.replace('text-', 'bg-').replace('600', '100')}`}>
           {React.cloneElement(icon, { className: `w-5 h-5 ${color}` })}
        </div>
      </CardHeader>
      <CardContent>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className={`text-2xl font-bold ${color}`}
        >
          {value}
        </motion.div>
        {trend && (
          <motion.p 
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="text-xs text-gray-400 mt-1"
          >
            {trend}
          </motion.p>
        )}
      </CardContent>
    </Card>
  );
};

export default PromoterStatsCard;