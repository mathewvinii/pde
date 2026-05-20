
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertCircle, CheckCircle2, Image as ImageIcon, Star, User, Tag, MapPin, CalendarDays, XCircle } from 'lucide-react';

const EvaluationDetailsView = ({ evaluation }) => {
  if (!evaluation) {
    return (
      <div className="p-4 text-center text-slate-500">
        <AlertCircle className="mx-auto h-8 w-8 text-slate-400 mb-2" />
        Nenhuma avaliação selecionada.
      </div>
    );
  }

  const getStatusBadgeVariant = (status) => {
    if (status === 'Aprovada') return 'bg-green-100 text-green-700 hover:bg-green-200';
    if (status === 'Pendente') return 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200';
    if (status === 'Reprovada') return 'bg-red-100 text-red-700 hover:bg-red-200';
    return 'bg-slate-100 text-slate-700 hover:bg-slate-200';
  };
  
  const pillarOrder = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];

  const sortedCriteriaResults = evaluation.criteria_results?.sort((a, b) => {
    const pillarAIndex = pillarOrder.indexOf(a.pillar?.toUpperCase());
    const pillarBIndex = pillarOrder.indexOf(b.pillar?.toUpperCase());
    if (pillarAIndex !== pillarBIndex) {
      return (pillarAIndex === -1 ? Infinity : pillarAIndex) - (pillarBIndex === -1 ? Infinity : pillarBIndex);
    }
    return (a.order || 0) - (b.order || 0); // Assuming 'order' field exists in criteria_results
  });


  return (
    <div className="space-y-6">
      <Card className="shadow-md rounded-lg">
        <CardHeader className="bg-slate-50 rounded-t-lg">
          <CardTitle className="text-xl text-slate-700">{evaluation.clientName}</CardTitle>
          <CardDescription className="text-slate-500">{evaluation.resaleName}</CardDescription>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 text-sm">
            <p className="flex items-center"><CalendarDays className="w-4 h-4 mr-2 text-slate-500" /> <strong>Data:</strong> {evaluation.evaluationDate ? format(parseISO(evaluation.evaluationDate), 'dd/MM/yyyy', { locale: ptBR }) : 'N/A'}</p>
            <p className="flex items-center"><Tag className="w-4 h-4 mr-2 text-slate-500" /> <strong>Canal:</strong> {evaluation.channel || 'N/A'}</p>
            <p className="flex items-center"><MapPin className="w-4 h-4 mr-2 text-slate-500" /> <strong>Local:</strong> {evaluation.state || 'N/A'}</p>
            <p className="flex items-center"><Star className="w-4 h-4 mr-2 text-slate-500" /> <strong>Score:</strong> <span className={`font-bold ${evaluation.score >= 70 ? 'text-green-600' : 'text-red-600'}`}>{evaluation.score}%</span></p>
            <p className="flex items-center"><User className="w-4 h-4 mr-2 text-slate-500" /> <strong>Avaliador:</strong> {evaluation.evaluatorName || 'N/A'}</p>
            <p className="flex items-center">
              <AlertCircle className="w-4 h-4 mr-2 text-slate-500" /> <strong>Status:</strong>
              <Badge className={`ml-2 ${getStatusBadgeVariant(evaluation.status)}`}>{evaluation.status}</Badge>
            </p>
          </div>
          {evaluation.status === 'Reprovada' && evaluation.reprovalReason && (
             <div className="md:col-span-2 p-3 bg-red-50 border border-red-200 rounded-md">
                <h4 className="font-semibold text-red-700 text-sm mb-1">Justificativa da Reprovação:</h4>
                <p className="text-red-600 text-sm">{evaluation.reprovalReason}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {sortedCriteriaResults && sortedCriteriaResults.length > 0 && (
        <Card className="shadow-md rounded-lg">
          <CardHeader className="bg-slate-50 rounded-t-lg">
            <CardTitle className="text-lg text-slate-700">Critérios Avaliados</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">Critério</TableHead>
                  <TableHead>Pilar</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Peso</TableHead>
                  <TableHead className="text-center">Foto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedCriteriaResults.map((item, index) => (
                  <TableRow key={item.criteria_id || index}>
                    <TableCell className="font-medium text-slate-700">{item.criteria_title}</TableCell>
                    <TableCell className="text-slate-600">{item.pillar}</TableCell>
                    <TableCell className="text-center">
                      {item.is_completed ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center text-slate-600">{item.weight || 'N/A'}</TableCell>
                    <TableCell className="text-center">
                      {item.image_url ? (
                        <a href={item.image_url} target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-800">
                          <ImageIcon className="w-5 h-5 mx-auto" />
                        </a>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EvaluationDetailsView;
