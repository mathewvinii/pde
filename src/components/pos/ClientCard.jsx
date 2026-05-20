import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Edit, Trash2, MapPin, Tag, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import ClientEvaluationTimeline from './ClientEvaluationTimeline';

function ClientCard({ client, onEdit, onDelete, revenda, isSelectionMode, isSelected, onSelect }) {
  const [showTimeline, setShowTimeline] = useState(false);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ativo':
        return <Badge className="bg-green-100 text-green-800 border-green-300">Ativo</Badge>;
      case 'inativo':
        return <Badge className="bg-red-100 text-red-800 border-red-300">Inativo</Badge>;
      case 'prospeccao':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">Prospecção</Badge>;
      default:
        return <Badge variant="outline">{status || 'N/A'}</Badge>;
    }
  };

  const handleCardClick = (e) => {
    if (e.target.closest('button')) {
      return;
    }
    if (isSelectionMode) {
      onSelect(!isSelected);
    }
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    if (client && client.id) {
      onDelete(client);
    } else {
      console.error('Cliente inválido para exclusão:', client);
    }
  };

  const handleEditClick = (e) => {
    e.stopPropagation();
    if (client && client.id) {
      onEdit(client);
    }
  };

  // Verificar se o cliente tem dados válidos
  if (!client || !client.id) {
    return null;
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      className={`w-full h-full rounded-xl transition-all duration-200 ${isSelectionMode ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-offset-2 ring-purple-500 bg-purple-50' : 'bg-white'}`}
      onClick={handleCardClick}
    >
      <Card className="flex flex-col h-full shadow-md hover:shadow-lg transition-shadow border">
        <CardHeader className="flex flex-row items-start gap-4 space-y-0 p-4">
          {isSelectionMode && (
            <div className="flex items-center h-full pt-1">
              <Checkbox
                checked={isSelected}
                onCheckedChange={onSelect}
                aria-label={`Selecionar ${client.fantasyName}`}
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
                <CardTitle className="text-base font-bold text-slate-800 truncate pr-2" title={client.fantasyName}>
                    {client.fantasyName}
                </CardTitle>
                {getStatusBadge(client.status)}
            </div>
            <p className="text-xs text-slate-500 truncate" title={client.companyName}>{client.companyName}</p>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0 flex-grow space-y-2 text-sm">
            <div className="flex items-center text-slate-600">
                <Tag className="w-4 h-4 mr-2 text-purple-500 flex-shrink-0" />
                <span className="truncate" title={client.channel}>{client.channel || 'Canal não definido'}</span>
            </div>
             <div className="flex items-center text-slate-600">
                <MapPin className="w-4 h-4 mr-2 text-purple-500 flex-shrink-0" />
                <span className="truncate" title={`${client.city}, ${client.state}`}>{client.city}, {client.state}</span>
            </div>
        </CardContent>
        <CardFooter className="p-3 bg-slate-50 border-t flex justify-end gap-2">
            {!isSelectionMode && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-500 hover:bg-purple-100 hover:text-purple-600"
                  title="Ver histórico FDS"
                  onClick={(e) => { e.stopPropagation(); setShowTimeline(true); }}
                >
                  <Activity className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-slate-500 hover:bg-red-100 hover:text-red-600" 
                  onClick={handleDeleteClick}
                  disabled={!client || !client.id}
                >
                    <Trash2 className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-slate-500 hover:bg-purple-100 hover:text-purple-600" 
                  onClick={handleEditClick}
                  disabled={!client || !client.id}
                >
                    <Edit className="w-4 h-4" />
                </Button>
              </>
            )}
        </CardFooter>
      </Card>
      <ClientEvaluationTimeline
        client={client}
        isOpen={showTimeline}
        onClose={() => setShowTimeline(false)}
      />
    </motion.div>
  );
}

export default React.memo(ClientCard);