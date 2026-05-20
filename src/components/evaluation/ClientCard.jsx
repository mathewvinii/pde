import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Store, MapPin, UserCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const ClientCard = ({ client, onBack, onClearClient }) => {
  const handleBack = onClearClient || onBack;
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="rounded-2xl shadow-sm overflow-hidden border border-slate-100">
        {/* Header roxo */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-4 py-3 text-white">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Store className="h-4 w-4 text-white" />
              </div>
              <h2 className="text-base font-bold truncate">{client.fantasyName}</h2>
            </div>
            <button
              onClick={handleBack}
              className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-purple-200 hover:text-white bg-white/10 hover:bg-white/20 transition-colors px-2.5 py-1.5 rounded-xl"
            >
              <ArrowLeft className="h-3 w-3" /> Trocar
            </button>
          </div>
          <p className="text-xs text-purple-200 mt-1 truncate">{client.companyName}</p>
        </div>

        {/* Info badges */}
        <div className="bg-white px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 flex items-center gap-1 py-1 text-xs">
              <Store className="h-3 w-3" />
              {client.channel}
            </Badge>
            {client.clientType && (
              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 flex items-center gap-1 py-1 text-xs">
                <UserCircle className="h-3 w-3" />
                {client.clientType}
              </Badge>
            )}
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 flex items-center gap-1 py-1 text-xs">
              <MapPin className="h-3 w-3" />
              {client.city}, {client.state}
            </Badge>
          </div>
          {client.address && (
            <p className="text-xs text-slate-400 mt-2">{client.address}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ClientCard;