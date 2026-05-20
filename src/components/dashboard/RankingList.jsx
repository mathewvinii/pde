import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trophy } from 'lucide-react';
import Avatar from '@/components/ui/Avatar'; // Reutilizando o componente Avatar

const RankingList = ({ title, data, valueLabel = 'Contagem' }) => {

  const getMedal = (index) => {
    if (index === 0) return <Trophy className="w-5 h-5 text-yellow-500 fill-yellow-400" />;
    if (index === 1) return <Trophy className="w-5 h-5 text-slate-400 fill-slate-300" />;
    if (index === 2) return <Trophy className="w-5 h-5 text-amber-700 fill-amber-500" />;
    return <span className="text-sm font-medium text-slate-400 w-5 text-center">{index + 1}</span>;
  };
  
  if (!data || data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm text-slate-400">Nenhum dado para exibir.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <ul className="space-y-3 pr-3">
        {data.map((item, index) => (
          <li key={item.name} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-2 w-10">
              {getMedal(index)}
            </div>
            <Avatar user={{ full_name: item.name }} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">{item.name}</p>
            </div>
            <div className="text-sm font-semibold text-slate-700">
              {item.count} <span className="font-normal text-xs text-slate-500">{valueLabel}</span>
            </div>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
};

export default RankingList;