import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, CalendarDays, AlertTriangle, CheckCircle, Phone, Edit } from 'lucide-react';
import { motion } from 'framer-motion';

const ResellerFinancialCard = ({ revenda, activeUsersCount, onDetailsClick }) => {
  const getStatusBadgeInfo = (status) => {
    switch (status) {
      case 'Em dia':
        return { variant: 'bg-green-100 text-green-700 border-green-300', icon: <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> };
      case 'Pendente':
        return { variant: 'bg-yellow-100 text-yellow-700 border-yellow-300', icon: <AlertTriangle className="w-3.5 h-3.5 mr-1.5" /> };
      case 'Bloqueado':
        return { variant: 'bg-red-100 text-red-700 border-red-300', icon: <AlertTriangle className="w-3.5 h-3.5 mr-1.5" /> };
      default:
        return { variant: 'bg-slate-100 text-slate-700 border-slate-300', icon: null };
    }
  };

  const statusInfo = getStatusBadgeInfo(revenda.financialStatus);
  const licenseValue = revenda.licenseValuePerUser || 50; // Default if not set
  const totalMonthlyValue = activeUsersCount * licenseValue;

  const currentMonthYear = revenda.lastPaymentMonthReference 
    ? (() => {
        const [year, month] = revenda.lastPaymentMonthReference.split('-').map(Number);
        const date = new Date(year, month -1); // month is 0-indexed
        // Format to next month if "Em dia", otherwise current month if "Pendente" or last paid month
        if(revenda.financialStatus === "Em dia") {
            date.setMonth(date.getMonth() + 1);
        }
        return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric'});
    })()
    : new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });


  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="h-full"
    >
      <Card className={`bg-white shadow-xl rounded-xl overflow-hidden flex flex-col justify-between h-full border-l-4 ${
        revenda.financialStatus === 'Em dia' ? 'border-green-500' : 
        revenda.financialStatus === 'Pendente' ? 'border-yellow-500' : 
        revenda.financialStatus === 'Bloqueado' ? 'border-red-500' : 'border-slate-300'
      }`}>
        <CardHeader className="pb-3 pt-5 px-5">
          <div className="flex justify-between items-start">
            <CardTitle className="text-xl font-bold text-slate-800 mb-1">{revenda.name}</CardTitle>
            <Badge className={`px-2.5 py-1 text-xs font-semibold flex items-center shadow-sm ${statusInfo.variant}`}>
              {statusInfo.icon}
              {revenda.financialStatus || 'N/A'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500">{revenda.code} - {revenda.state}</p>
        </CardHeader>
        <CardContent className="px-5 pb-4 space-y-3 text-sm text-slate-600 flex-grow">
          <div className="flex items-center">
            <Users className="w-4 h-4 mr-2 text-purple-500" />
            <span><strong>Usuários Ativos:</strong> {activeUsersCount}</span>
          </div>
          <div className="flex items-center">
            <DollarSign className="w-4 h-4 mr-2 text-green-500" />
            <span><strong>Valor Mensal:</strong> R$ {totalMonthlyValue.toFixed(2)}</span>
          </div>
          <div className="flex items-center">
            <CalendarDays className="w-4 h-4 mr-2 text-blue-500" />
            <span><strong>Mês Referência:</strong> {currentMonthYear}</span>
          </div>
          {revenda.financialContactName && (
            <div className="flex items-center">
              <Phone className="w-4 h-4 mr-2 text-slate-500" />
              <span>{revenda.financialContactName} {revenda.financialContactWhatsApp && `(${revenda.financialContactWhatsApp})`}</span>
            </div>
          )}
        </CardContent>
        <CardFooter className="bg-slate-50 p-4 border-t border-slate-200">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full text-purple-600 hover:bg-purple-100 hover:text-purple-700 flex items-center gap-2 transition-colors duration-150"
            onClick={() => onDetailsClick(revenda)}
          >
            <Edit className="w-4 h-4" /> Ver Detalhes e Pagamentos
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
};

export default ResellerFinancialCard;