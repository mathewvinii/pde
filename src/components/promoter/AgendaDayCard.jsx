import React from 'react';
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { motion } from 'framer-motion';

const AgendaDayCard = ({ day, date, clientCount, onClick, isActive, isToday }) => {
  return (
    <Card 
      className={cn(
        "p-4 cursor-pointer transition-all duration-200 border overflow-hidden",
        isActive 
          ? "bg-purple-100 border-purple-300 shadow-md" 
          : "bg-white hover:bg-gray-50 border-gray-200",
        isToday && !isActive && "border-purple-300 bg-purple-50"
      )}
      onClick={onClick}
    >
      <div className="flex flex-col items-center">
        <p className={cn(
          "text-sm uppercase font-semibold mb-1",
          isActive ? "text-purple-700" : isToday ? "text-purple-600" : "text-gray-600"
        )}>
          {day}
        </p>
        <p className={cn(
          "text-xl font-bold mb-2",
          isActive ? "text-purple-800" : isToday ? "text-purple-700" : "text-gray-800"
        )}>
          {date}
        </p>
        
        <div className="h-2 w-full bg-gray-100 rounded-full mt-1 overflow-hidden">
          <motion.div 
            className={cn(
              "h-full rounded-full",
              isActive ? "bg-purple-600" : isToday ? "bg-purple-500" : "bg-gray-300"
            )}
            initial={{ width: 0 }}
            animate={{ width: clientCount > 0 ? '100%' : '0%' }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        </div>
        
        <p className={cn(
          "text-sm mt-2",
          isActive ? "text-purple-700" : isToday ? "text-purple-600" : "text-gray-500",
          "font-medium"
        )}>
          {clientCount} {clientCount === 1 ? 'cliente' : 'clientes'}
        </p>
      </div>
    </Card>
  );
};

export default AgendaDayCard;