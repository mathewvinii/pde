import React from 'react';
import { Button } from "@/components/ui/button";
import { MapPin, Clock, AlertCircle, CheckCircle, ChevronRight } from "lucide-react";
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';

const AgendaClientItem = ({ clientAgenda, onStartEvaluation, user }) => {
  // Verificar se o usuário tem permissão para iniciar avaliação
  const canInitiateEvaluation = 
    user?.tipo_usuario === "Administrador" || 
    user?.permissoes?.IniciarAvaliacaoPromotor?.visualizar === true;

  // Status do agendamento (com cores materializadas)
  const getStatusColor = (status) => {
    switch (status) {
      case 'Agendado': return 'bg-blue-500';
      case 'Em Andamento': return 'bg-amber-500';
      case 'Concluído': return 'bg-green-500';
      case 'Cancelado': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  // Formatar a hora se estiver disponível
  const formattedTime = clientAgenda.scheduledTime ? 
    clientAgenda.scheduledTime : 
    'Horário flexível';

  // Ripple effect para o botão
  const buttonVariants = {
    rest: { scale: 1 },
    hover: { scale: 1.05 },
    tap: { scale: 0.95 }
  };

  return (
    <motion.div 
      className="p-4 border-b last:border-none hover:bg-gray-50"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ backgroundColor: "rgba(249, 250, 251, 1)" }}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-grow">
          <div className="flex items-start gap-3">
            <div className="relative pt-1">
              <div className={`h-4 w-4 rounded-full ${getStatusColor(clientAgenda.status)}`} />
              <div className="absolute left-2 top-1.5 h-full w-0.5 bg-gray-200" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 text-lg">{clientAgenda.clientName}</h3>
              
              <div className="space-y-1 mt-2">
                {clientAgenda.clientAddress && (
                  <p className="text-gray-600 text-sm flex items-center">
                    <MapPin className="w-4 h-4 mr-1 text-gray-400" />
                    {clientAgenda.clientAddress}
                  </p>
                )}
                
                <p className="text-gray-600 text-sm flex items-center">
                  <Clock className="w-4 h-4 mr-1 text-gray-400" />
                  {formattedTime}
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3 mt-2 md:mt-0">
          {clientAgenda.status === 'Concluído' ? (
            <div className="flex items-center text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
              <CheckCircle className="w-4 h-4 mr-1" />
              <span className="text-sm font-medium">Concluído</span>
            </div>
          ) : clientAgenda.status === 'Cancelado' ? (
            <div className="flex items-center text-red-600 bg-red-50 px-3 py-1.5 rounded-full">
              <AlertCircle className="w-4 h-4 mr-1" />
              <span className="text-sm font-medium">Cancelado</span>
            </div>
          ) : (
            <motion.div 
              variants={buttonVariants}
              initial="rest"
              whileHover="hover"
              whileTap="tap"
            >
              <Button
                onClick={() => onStartEvaluation(clientAgenda)}
                disabled={!canInitiateEvaluation || clientAgenda.status === 'Concluído' || clientAgenda.status === 'Cancelado'}
                className="bg-purple-600 hover:bg-purple-700 transition-colors duration-300 shadow-md hover:shadow-lg"
              >
                Iniciar Avaliação
                <ChevronRight className="ml-1 w-4 h-4" />
              </Button>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default AgendaClientItem;