import React from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label"; // Corrigido: import em vez de require
import { Pencil, Trash2, TrendingUp, CheckCircle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function MatrixCard({ item, onEdit, onDelete, onStatusChange }) {
  const statusBadgeVariant = item.status === 'ativo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700';
  const StatusIcon = item.status === 'ativo' ? CheckCircle : XCircle;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className="h-full"
    >
      <Card className="bg-white rounded-xl shadow-lg hover:shadow-purple-100 transition-all duration-300 border border-slate-200 h-full flex flex-col">
        <CardHeader className="pb-3">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
                <div className="p-2.5 bg-purple-100 rounded-lg text-purple-600">
                    <TrendingUp size={22} />
                </div>
                <div>
                    <CardTitle className="text-xl font-bold text-slate-800">{item.name}</CardTitle>
                    {item.description && (
                    <CardDescription className="text-slate-500 text-xs mt-0.5 line-clamp-2">{item.description}</CardDescription>
                    )}
                </div>
            </div>
            <Badge className={`px-2.5 py-1 text-xs font-medium ${statusBadgeVariant}`}>
                <StatusIcon size={14} className="mr-1.5"/>
                {item.status === 'ativo' ? 'Ativo' : 'Inativo'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex-grow pt-2 pb-4">
          <div className="text-sm text-slate-600">
            <span className="font-medium">Ordem de Exibição:</span> {item.order}
          </div>
        </CardContent>
        <CardFooter className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Switch
              checked={item.status === 'ativo'}
              onCheckedChange={onStatusChange}
              id={`status-switch-${item.id}`}
            />
            <Label htmlFor={`status-switch-${item.id}`} className="text-xs text-slate-600 cursor-pointer">
              {item.status === 'ativo' ? 'Manter Ativo' : 'Manter Inativo'}
            </Label>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={onEdit} className="h-9 w-9 text-slate-700 hover:bg-slate-200 hover:text-purple-600">
              <Pencil size={16} />
            </Button>
            <Button variant="outline" size="icon" onClick={onDelete} className="h-9 w-9 text-red-600 hover:bg-red-100 border-red-200 hover:border-red-300">
              <Trash2 size={16} />
            </Button>
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

// Linha removida: const { Label } = require("@/components/ui/label");