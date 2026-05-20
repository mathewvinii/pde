import React, { useRef } from 'react';
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format, parseISO, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Image, MapPin, User, Clock, Tag, Award, AlertTriangle, FileText, Check, X, Download, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const EvaluationDetailsModal = ({ isOpen, onClose, title, evaluation: singleEvaluation, evaluations: multipleEvaluations, isSingleView }) => {
  const contentRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const { toast } = useToast();
  const [expandedImage, setExpandedImage] = React.useState(null);
  const [expandedPillars, setExpandedPillars] = React.useState({});
  const [usersMap, setUsersMap] = React.useState({});

  const togglePillar = (name) => setExpandedPillars(prev => ({ ...prev, [name]: !prev[name] }));

  React.useEffect(() => {
    if (isOpen) {
      const loadUsers = async () => {
        try {
          const { User } = await import('@/entities');
          const users = await User.list();
          const map = {};
          users.forEach(user => {
            if (user.full_name) map[user.full_name] = user.apelido || user.nickname;
          });
          setUsersMap(map);
        } catch (err) {
          console.error('Erro ao carregar usuários:', err);
        }
      };
      loadUsers();
    }
  }, [isOpen]);

  const currentEvaluations = isSingleView && singleEvaluation ? [singleEvaluation] : (multipleEvaluations || []);
  if (!currentEvaluations || currentEvaluations.length === 0) return null;

  const loadHtml2Canvas = () => new Promise((resolve, reject) => {
    if (window.html2canvas) { resolve(window.html2canvas); return; }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js';
    script.onload = () => window.html2canvas ? resolve(window.html2canvas) : reject(new Error('html2canvas não carregou'));
    script.onerror = () => reject(new Error('Falha ao carregar html2canvas'));
    document.head.appendChild(script);
  });

  const downloadAsPNG = async () => {
    if (!contentRef.current || !isSingleView || !singleEvaluation) return;
    try {
      const html2canvas = await loadHtml2Canvas();
      const originalElement = contentRef.current;
      const clonedElement = originalElement.cloneNode(true);
      Object.assign(clonedElement.style, { position: 'absolute', top: '-9999px', left: '-9999px', width: originalElement.offsetWidth + 'px', height: 'auto', maxHeight: 'none', overflow: 'visible', backgroundColor: '#ffffff', padding: '20px' });
      const clonedScrollArea = clonedElement.querySelector('[data-radix-scroll-area-viewport]');
      if (clonedScrollArea) Object.assign(clonedScrollArea.style, { height: 'auto', maxHeight: 'none', overflow: 'visible' });
      document.body.appendChild(clonedElement);
      await new Promise(resolve => setTimeout(resolve, 100));
      const canvas = await html2canvas(clonedElement, { width: clonedElement.offsetWidth, height: clonedElement.offsetHeight, useCORS: true, allowTaint: true, scale: 1.5, backgroundColor: '#ffffff', logging: false, onclone: (clonedDoc) => { clonedDoc.querySelectorAll('*').forEach(el => { if (['hidden','auto'].includes(el.style.overflow)) el.style.overflow = 'visible'; if (el.style.maxHeight) el.style.maxHeight = 'none'; if (['fixed','sticky'].includes(el.style.position)) el.style.position = 'static'; }); } });
      document.body.removeChild(clonedElement);
      const cleanString = (str) => str.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
      const fileName = `${cleanString(singleEvaluation.formTitle || singleEvaluation.pillar || 'Avaliacao')}_${cleanString(singleEvaluation.evaluatorName || 'SemAvaliador')}_${cleanString(singleEvaluation.clientName || 'SemCliente')}.png`;
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
        document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
        toast({ title: "Download concluído", description: `Arquivo salvo como: ${fileName}` });
      }, 'image/png');
    } catch {
      toast({ title: "Erro no download", description: "Não foi possível gerar o arquivo PNG.", variant: "destructive" });
    }
  };

  const getStatusStyle = (status) => {
    if (status === 'Aprovada') return 'bg-green-50 text-green-700 border-green-200';
    if (status === 'Pendente') return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    if (status === 'Reprovada') return 'bg-red-50 text-red-700 border-red-200';
    if (status === 'Enviada') return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const getPillarColor = (pct) => {
    if (pct === 100) return { bar: 'bg-green-500', text: 'text-green-700', bg: 'bg-green-50', border: 'border-green-100' };
    if (pct >= 70) return { bar: 'bg-amber-400', text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-100' };
    return { bar: 'bg-red-400', text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' };
  };

  const renderCriteriaDetails = (criteriaResults) => {
    if (!criteriaResults || criteriaResults.length === 0)
      return <p className="text-sm text-slate-400 py-4 text-center">Nenhum critério detalhado para esta avaliação.</p>;

    const pillars = {};
    criteriaResults.forEach(cr => {
      if (!pillars[cr.pillar]) pillars[cr.pillar] = [];
      pillars[cr.pillar].push(cr);
    });

    return Object.entries(pillars).map(([pillarName, criteriaList]) => {
      const maxPts = criteriaList.reduce((s, cr) => s + (cr.weight || 0), 0);
      const earnedPts = criteriaList.reduce((s, cr) => s + (cr.is_completed ? (cr.weight || 0) : 0), 0);
      const isOpenPillar = expandedPillars[pillarName] ?? false;
      const pct = maxPts > 0 ? Math.round((earnedPts / maxPts) * 100) : 0;
      const colors = getPillarColor(pct);

      return (
        <div key={pillarName} className={`mb-3 rounded-2xl border overflow-hidden ${colors.border}`}>
          <button
            className={`w-full flex items-center justify-between px-4 py-3 ${colors.bg} hover:brightness-95 transition-all`}
            onClick={() => togglePillar(pillarName)}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-purple-700 uppercase tracking-wider">{pillarName}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-bold ${colors.text}`}>{earnedPts} / {maxPts} pts</span>
              <div className="w-20 h-1.5 bg-white/60 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${colors.bar} transition-all`} style={{ width: `${pct}%` }} />
              </div>
              <span className={`text-xs font-bold ${colors.text}`}>{pct}%</span>
              {isOpenPillar
                ? <ChevronUp className="w-4 h-4 text-slate-400" />
                : <ChevronDown className="w-4 h-4 text-slate-400" />
              }
            </div>
          </button>

          {isOpenPillar && (
            <div className="p-3 bg-white grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {criteriaList.map(cr => {
                const photo = cr.image_url || cr.photoUrl || null;
                const completed = cr.is_completed;
                return (
                  <div key={cr.criteria_id || cr.questionId}
                    className={`rounded-xl border overflow-hidden flex flex-col ${completed ? 'border-green-200 bg-green-50/50' : 'border-red-200 bg-red-50/50'}`}>
                    {photo ? (
                      <div className="w-full h-24 bg-slate-100 overflow-hidden cursor-zoom-in" onClick={() => setExpandedImage(photo)}>
                        <img src={photo} alt={cr.criteria_title || ''} className="w-full h-full object-cover hover:scale-105 transition-transform" onError={(e) => { e.target.parentElement.style.display = 'none'; }} />
                      </div>
                    ) : (
                      <div className="w-full h-12 bg-slate-100 flex items-center justify-center">
                        <Image className="w-4 h-4 text-slate-300" />
                      </div>
                    )}
                    <div className="p-1.5 flex-1 flex flex-col gap-0.5">
                      <p className="text-[10px] text-slate-700 font-medium leading-tight line-clamp-2">{cr.criteria_title || cr.question_text || 'Critério'}</p>
                      {cr.market_price != null && cr.market_price !== '' && !isNaN(parseFloat(cr.market_price)) && (
                        <p className="text-[10px] text-amber-700 font-semibold mt-0.5">💰 R$ {parseFloat(cr.market_price).toFixed(2).replace('.', ',')}</p>
                      )}
                      <div className="flex items-center justify-between mt-auto pt-0.5">
                        {cr.weight !== undefined
                          ? <span className={`text-[10px] font-bold ${completed ? 'text-green-700' : 'text-slate-400'}`}>{completed ? `+${cr.weight}` : `0/${cr.weight}`} pts</span>
                          : <span />}
                        {completed !== undefined && (completed
                          ? <Check className="w-3 h-3 text-green-500 shrink-0" />
                          : <X className="w-3 h-3 text-red-400 shrink-0" />)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    });
  };

  const renderCustomFormResponses = (responses, formTitle, evaluation) => {
    if (!responses || responses.length === 0)
      return <p className="text-sm text-slate-400 py-4 text-center">Nenhuma resposta para este formulário.</p>;

    return (
      <div>
        {/* Score banner */}
        {evaluation?.score !== undefined && (
          <div className="flex items-center gap-3 bg-purple-50 border border-purple-100 rounded-2xl px-4 py-3 mb-4">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <Award className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-[10px] text-purple-500 font-medium uppercase tracking-wide">Pontuação Total</p>
              <p className="text-lg font-extrabold text-purple-700 leading-tight">{evaluation.score} pts</p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {responses.map((resp, index) => (
            <div key={resp.questionId || `resp-${index}`} className="bg-slate-50 rounded-2xl border border-slate-100 p-4">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-[10px] font-extrabold text-purple-600">{index + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-700 mb-1 leading-snug">{resp.question_text || `Pergunta ${index + 1}`}</p>
                  <p className="text-sm text-slate-800 font-medium">{resp.answer || <span className="text-slate-400 italic">Não respondida</span>}</p>

                  {resp.conditionalResponses?.length > 0 && (
                    <div className="mt-2 pl-3 border-l-2 border-purple-200 space-y-1">
                      <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Detalhes adicionais</p>
                      {resp.conditionalResponses.map((condResp, ci) => (
                        <div key={ci} className="text-xs text-slate-600">
                          <span className="font-semibold text-purple-700">{condResp.optionText}:</span> {condResp.value || <span className="text-slate-400 italic">Não preenchido</span>}
                        </div>
                      ))}
                    </div>
                  )}

                  {resp.photoUrl && (
                    <div className="mt-2">
                      <img src={resp.photoUrl} alt="Foto" className="max-w-full rounded-xl border border-slate-200 max-h-48 object-contain cursor-zoom-in hover:opacity-90 transition-opacity" onClick={() => setExpandedImage(resp.photoUrl)} onError={(e) => { e.target.style.display = 'none'; }} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const ev = currentEvaluations[0];
  const evalDate = ev?.evaluationDate && isValid(parseISO(ev.evaluationDate))
    ? format(parseISO(ev.evaluationDate), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
    : 'Data inválida';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl md:max-w-3xl lg:max-w-4xl h-[92vh] flex flex-col p-0 overflow-hidden rounded-3xl border-0 shadow-2xl">

        {/* Header gradiente */}
        <div className="bg-gradient-to-br from-[#5B21B6] via-[#6D28D9] to-[#4338CA] px-6 pt-6 pb-5 flex-shrink-0 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/15 rounded-2xl flex items-center justify-center border border-white/20 flex-shrink-0">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-white font-extrabold text-base leading-tight">{title || ev?.formTitle || ev?.pillar || 'Detalhes da Avaliação'}</h2>
                  {isSingleView && ev && (
                    <p className="text-white/55 text-xs mt-0.5">{evalDate}</p>
                  )}
                </div>
              </div>
              {isSingleView && ev?.status && (
                <span className={`flex-shrink-0 text-[10px] font-bold px-3 py-1 rounded-full border ${getStatusStyle(ev.status)}`}>
                  {ev.status}
                </span>
              )}
            </div>

            {/* Meta info row */}
            {isSingleView && ev && (
              <div className="flex flex-wrap gap-3 mt-4">
                <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-1.5 text-xs text-white/80">
                  <MapPin className="w-3 h-3 text-white/60" />
                  <span className="font-medium">{ev.clientName || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-1.5 text-xs text-white/80">
                  <User className="w-3 h-3 text-white/60" />
                  <span className="font-medium">{usersMap[ev.evaluatorName] || ev.evaluatorNickname || ev.evaluatorName || 'N/A'}</span>
                </div>
                {(ev.channel || ev.state) && (
                  <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-3 py-1.5 text-xs text-white/80">
                    <Tag className="w-3 h-3 text-white/60" />
                    <span className="font-medium">{[ev.channel, ev.state].filter(Boolean).join(' · ')}</span>
                  </div>
                )}
                {ev.score !== undefined && ev.score !== null && (
                  <div className="flex items-center gap-1.5 bg-white/15 rounded-xl px-3 py-1.5 text-xs text-white font-bold">
                    <Award className="w-3 h-3 text-yellow-300" />
                    <span>{ev.score} {ev.evaluationType === 'Custom' ? 'pts' : '%'}</span>
                  </div>
                )}
              </div>
            )}

            {/* Reproval reason */}
            {isSingleView && ev?.reprovalReason && (
              <div className="mt-3 flex items-start gap-2 bg-red-500/20 border border-red-300/30 rounded-xl px-3 py-2">
                <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                <p className="text-xs text-red-100"><span className="font-semibold">Motivo Reprovação:</span> {ev.reprovalReason}</p>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div ref={contentRef} className="flex-1 overflow-hidden">
          <ScrollArea ref={scrollAreaRef} className="h-full">
            <div className="p-5">
              {isSingleView && ev?.evaluationType !== 'Custom' && renderCriteriaDetails(ev.criteria_results)}
              {isSingleView && ev?.evaluationType === 'Custom' && renderCustomFormResponses(ev.custom_form_responses, ev.formTitle, ev)}

              {!isSingleView && (
                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="text-xs font-semibold text-slate-600">Cliente</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-600">Data</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-600">Status</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-600">Pilar/Form.</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-600">Canal</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-600">Avaliador</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-600 text-right">Score</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentEvaluations.map(ev_multi => (
                        <TableRow key={ev_multi.id} className="hover:bg-purple-50/30 transition-colors">
                          <TableCell className="text-sm font-medium text-slate-800">{ev_multi.clientName}</TableCell>
                          <TableCell className="text-xs text-slate-500">{isValid(parseISO(ev_multi.evaluationDate)) ? format(parseISO(ev_multi.evaluationDate), 'dd/MM/yyyy', { locale: ptBR }) : 'Inválida'}</TableCell>
                          <TableCell>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusStyle(ev_multi.status)}`}>{ev_multi.status}</span>
                          </TableCell>
                          <TableCell className="text-xs text-slate-600">{ev_multi.evaluationType === 'Custom' ? (ev_multi.formTitle || 'Formulário') : (ev_multi.pillar || 'N/A')}</TableCell>
                          <TableCell className="text-xs text-slate-600">{ev_multi.channel}</TableCell>
                          <TableCell className="text-xs text-slate-600">{usersMap[ev_multi.evaluatorName] || ev_multi.evaluatorName}</TableCell>
                          <TableCell className="text-xs font-bold text-purple-700 text-right">{ev_multi.score !== undefined ? `${ev_multi.score}${ev_multi.evaluationType === 'Custom' ? ' pts' : '%'}` : '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Lightbox */}
        {expandedImage && (
          <div className="fixed inset-0 z-[9999] bg-black/85 flex items-center justify-center" onClick={() => setExpandedImage(null)}>
            <img src={expandedImage} alt="Imagem expandida" className="max-w-[90vw] max-h-[90vh] rounded-2xl shadow-2xl object-contain" onClick={(e) => e.stopPropagation()} />
            <button onClick={() => setExpandedImage(null)} className="absolute top-4 right-4 text-white bg-black/50 rounded-full w-10 h-10 flex items-center justify-center hover:bg-black/70 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Footer */}
        <DialogFooter className="px-5 py-4 border-t border-slate-100 bg-white flex-shrink-0 flex items-center justify-between gap-2">
          <div />
          <div className="flex items-center gap-2">
            {isSingleView && singleEvaluation && (
              <Button onClick={downloadAsPNG} variant="outline" className="rounded-xl text-slate-600 border-slate-200 hover:bg-slate-50 text-xs h-9 gap-1.5">
                <Download className="w-3.5 h-3.5" /> Baixar PNG
              </Button>
            )}
            <Button onClick={onClose} className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs h-9 px-5">
              Fechar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EvaluationDetailsModal;