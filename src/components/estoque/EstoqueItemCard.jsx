import React from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, ArrowUp, ArrowDown, Package, Scale } from 'lucide-react';

const EstoqueItemCard = ({ item, onViewDetails }) => {
  const getBadgeColor = (tipo) => {
    switch (tipo) {
      case 'Material Leve': return 'bg-green-100 text-green-700 border-green-200';
      case 'Semi Durável': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'Material Pesado': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <Card className="w-full shadow-md rounded-xl overflow-hidden border">
      <CardHeader className="flex flex-row items-start gap-4 p-4">
        <img 
          src={item.material?.imagem_material || 'https://via.placeholder.com/64'} 
          alt={item.material?.descricao_material} 
          className="w-16 h-16 object-cover rounded-md flex-shrink-0"
        />
        <div className="flex-1">
          <CardTitle className="text-base font-semibold text-gray-800 leading-tight">
            {item.material?.descricao_material || 'Descrição indisponível'}
          </CardTitle>
          <p className="text-xs text-gray-500 font-mono mt-1">
            {item.material?.codigo_material || 'N/A'}
          </p>
          <Badge variant="outline" className={`mt-2 text-xs font-medium ${getBadgeColor(item.material?.tipo_material)}`}>
            {item.material?.tipo_material || 'N/A'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 border-t space-y-3 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Saldo Anterior:</span>
          <span className="font-medium text-gray-800">{item.initialStock}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-green-600 flex items-center gap-1"><ArrowUp className="w-4 h-4" /> Entradas:</span>
          <span className="font-medium text-green-600">+{item.entries}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-red-600 flex items-center gap-1"><ArrowDown className="w-4 h-4" /> Saídas:</span>
          <span className="font-medium text-red-600">-{item.exits}</span>
        </div>
        <div className="flex justify-between items-center pt-3 border-t mt-2">
          <span className="font-bold text-base text-gray-800 flex items-center gap-2"><Scale className="w-4 h-4" /> Saldo Final:</span>
          <span className="font-bold text-xl text-gray-900">{item.finalBalance}</span>
        </div>
      </CardContent>
      {item.exits > 0 && (
        <CardFooter className="p-3 bg-gray-50">
          <Button 
            variant="ghost" 
            className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={() => onViewDetails(item.material_id, item.material.descricao_material)}
          >
            <Eye className="w-4 h-4 mr-2" />
            Ver Detalhes das Saídas
          </Button>
        </CardFooter>
      )}
    </Card>
  );
};

export default EstoqueItemCard;