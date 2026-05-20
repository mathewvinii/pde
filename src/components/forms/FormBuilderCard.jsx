import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, FileText, MapPin, Users, Tag, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function FormBuilderCard({ form, onEdit, onDelete, revendasMap }) {
  const revendaNomes = form.resaleIds && form.resaleIds.length > 0
    ? form.resaleIds.map(id => revendasMap[id]?.name || id).join(', ')
    : 'Todas as Revendas';

  const cardAnimation = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3, ease: "easeOut" } },
    hover: { scale: 1.03, boxShadow: "0px 10px 20px rgba(0,0,0,0.1)", transition: { duration: 0.2 } }
  };
  
  const statusColor = form.status === 'ativo' ? 'bg-green-500' : 'bg-slate-400';
  const statusTextColor = form.status === 'ativo' ? 'text-green-700 bg-green-100 border-green-300' : 'text-slate-700 bg-slate-100 border-slate-300';
  const statusIcon = form.status === 'ativo' ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />;


  return (
    <motion.div variants={cardAnimation} initial="initial" animate="animate" whileHover="hover" className="h-full">
      <Card className="flex flex-col h-full bg-white shadow-lg rounded-xl overflow-hidden border border-slate-200 hover:border-purple-300 transition-all duration-200">
        <CardHeader className="p-5 border-b border-slate-200 bg-slate-50/70">
          <div className="flex justify-between items-start">
            <FileText className="w-10 h-10 text-purple-500 bg-purple-100 p-2 rounded-lg shadow-sm" />
            <Badge className={`${statusTextColor} font-medium px-2.5 py-1 text-xs flex items-center gap-1.5 rounded-full`}>
              {statusIcon} {form.status === 'ativo' ? 'Ativo' : 'Inativo'}
            </Badge>
          </div>
          <CardTitle className="mt-3 text-lg font-semibold text-slate-800 truncate" title={form.title}>
            {form.title}
          </CardTitle>
          {form.description && (
            <CardDescription className="text-xs text-slate-500 mt-1 h-8 overflow-hidden text-ellipsis" title={form.description}>
              {form.description}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="p-5 space-y-3 text-sm flex-grow">
          <div className="flex items-center text-slate-600">
            <MapPin className="w-4 h-4 mr-2.5 text-slate-400" />
            <span className="font-medium mr-1">UF:</span> {form.state || 'Todos'}
          </div>
          <div className="flex items-start text-slate-600">
            <Users className="w-4 h-4 mr-2.5 text-slate-400 mt-0.5 flex-shrink-0" />
            <div>
                <span className="font-medium mr-1">Revendas:</span> 
                <span className="text-slate-500 line-clamp-2" title={revendaNomes}>{revendaNomes}</span>
            </div>
          </div>
          <div className="flex items-center text-slate-600">
            <Tag className="w-4 h-4 mr-2.5 text-slate-400" />
            <span className="font-medium mr-1">Perguntas:</span> {form.questions?.length || 0}
          </div>
          {form.lastUpdate && (
            <p className="text-xs text-slate-400 pt-2 text-right">
              Última atualização: {format(parseISO(form.lastUpdate), "dd/MM/yy 'às' HH:mm", { locale: ptBR })}
            </p>
          )}
        </CardContent>
        <CardFooter className="p-4 border-t border-slate-200 bg-slate-50/70 flex justify-end gap-2">
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => { e.stopPropagation(); onDelete(form); }}
              className="text-red-500 hover:bg-red-100 hover:text-red-600 px-3 py-1.5 rounded-md"
              aria-label="Excluir Formulário"
            >
              <Trash2 className="w-4 h-4 mr-1.5" /> Excluir
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => { e.stopPropagation(); onEdit(form); }}
            className="text-purple-600 border-purple-300 hover:bg-purple-50 hover:border-purple-400 px-3 py-1.5 rounded-md shadow-sm"
            aria-label="Editar Formulário"
          >
            <Edit className="w-4 h-4 mr-1.5" /> Editar
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}