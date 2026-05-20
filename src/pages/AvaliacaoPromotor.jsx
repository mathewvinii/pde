import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Client } from '@/entities/Client';
import { Evaluation } from '@/entities/Evaluation';
import { Criteria } from '@/entities/Criteria';
import { FotografiaSucesso } from '@/entities/FotografiaSucesso';
import { Agenda } from '@/entities/Agenda';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, CheckCircle, Save, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/components/ui/use-toast';
import { createPageUrl } from '@/utils';
import { useFormPersistence } from '@/components/hooks/useFormPersistence';
import ClientCard from '@/components/evaluation/ClientCard';
import EvaluationProgress from '@/components/evaluation/EvaluationProgress';
import EvaluationTabs from '@/components/evaluation/EvaluationTabs';
import PillarCriteriaRenderer from '@/components/evaluation/PillarCriteriaRenderer';
import CompleteEvaluationModal from '@/components/evaluation/CompleteEvaluationModal';
import SuccessTransitionScreen from '@/components/evaluation/SuccessTransitionScreen';
import PromoterActivitiesModal from '@/components/promoter/PromoterActivitiesModal';
import { compressImage } from '@/utils/imageCompression';
import { UploadFile } from '@/integrations/Core';
import { AnimatePresence } from 'framer-motion';

const SUBPAGES = ['PRESENÇA', 'POSICIONAMENTO', 'VISIBILIDADE', 'PREÇO'];

const initialEvaluationDataState = {
  clientId: null,
  clientName: '',
  clientLatitude: null,
  clientLongitude: null,
  state: '',
  channel: '',
  resaleName: '',
  clientType: '',
  salespersonName: '',
  evaluatorName: '',
  evaluatorRole: '',
  evaluationDate: null,
  status: 'Pendente',
  score: 0,
  evaluationType: 'Promotor',
  criteria_results: [],
  observations: ''
};

export default function AvaliacaoPromotor() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  // Params
  const clientId = searchParams.get('clientId');
  const agendaId = searchParams.get('agendaId');

  // States
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const [fotografiaSucesso, setFotografiaSucesso] = useState(null);
  const [sortedCriteria, setSortedCriteria] = useState([]);
  const [currentPillar, setCurrentPillar] = useState('PRESENÇA');
  const [uploadingImage, setUploadingImage] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [activitiesItem, setActivitiesItem] = useState(null);
  const [agendaItem, setAgendaItem] = useState(null);

  // Persistence
  const [evaluationData, setEvaluationData, clearEvaluationData] = useFormPersistence(
    `promotor_evaluation_${clientId || 'temp'}`,
    initialEvaluationDataState
  );

  const normalizeChannel = (s) => (s || '').replace(/[\/\-\s]/g, '').toLowerCase();

  // Load initial data
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const user = await base44.auth.me();
        setCurrentUser(user);

        // Fetch client
        if (!clientId) {
          toast({ title: 'Erro', description: 'Cliente não especificado', variant: 'destructive' });
          navigate(createPageUrl('AgendaDeAvaliacao'));
          return;
        }

        const client = await Client.get(clientId);
        setSelectedClient(client);

        // Fetch agenda item if provided
        if (agendaId) {
          const agenda = await Agenda.get(agendaId);
          setAgendaItem(agenda);
        }

        // Fetch FDS for client's channel and state
        const allFDS = await FotografiaSucesso.filter({ status: 'ativo' });
        const fds = allFDS.find(
          (f) => normalizeChannel(f.canalNome) === normalizeChannel(client.channel) && f.estado === client.state
        );

        if (!fds) {
          toast({
            title: 'Erro de Configuração',
            description: `Fotografia de Sucesso não configurada para o canal ${client.channel} no estado ${client.state}.`,
            variant: 'destructive',
          });
          navigate(createPageUrl('AgendaDeAvaliacao'));
          return;
        }

        // Fetch criteria for FDS
        const criteriaData = await Criteria.filter({ fotografiaSucessoId: fds.id });
        const sorted = criteriaData.sort((a, b) => {
          if (a.pillar === b.pillar) {
            return (a.order || 0) - (b.order || 0);
          }
          const pilarOrder = { PRESENÇA: 1, POSICIONAMENTO: 2, VISIBILIDADE: 3, PREÇO: 4 };
          return pilarOrder[a.pillar] - pilarOrder[b.pillar];
        });

        setFotografiaSucesso(fds);
        setSortedCriteria(sorted);
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
        toast({ title: 'Erro', description: 'Falha ao carregar dados da avaliação', variant: 'destructive' });
        navigate(createPageUrl('AgendaDeAvaliacao'));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [clientId, agendaId, navigate, toast]);

  // Initialize evaluation data when client and criteria are loaded
  useEffect(() => {
    if (selectedClient && fotografiaSucesso && sortedCriteria.length > 0 && currentUser) {
      setEvaluationData((prev) => {
        const existingResultsMap = new Map(prev.criteria_results.map((res) => [res.criteria_id, res]));

        const newCriteriaResults = sortedCriteria.map((criteria) => {
          const existingResult = existingResultsMap.get(criteria.id);
          return {
            criteria_id: criteria.id,
            criteria_title: criteria.title,
            pillar: criteria.pillar,
            is_completed: existingResult?.is_completed || false,
            image_url: existingResult?.image_url || null,
            weight: criteria.weight || 1,
            market_price: existingResult?.market_price ?? null,
          };
        });

        return {
          ...prev,
          clientId: selectedClient.id,
          clientName: selectedClient.fantasyName,
          clientLatitude: selectedClient.latitude,
          clientLongitude: selectedClient.longitude,
          state: selectedClient.state,
          channel: selectedClient.channel,
          resaleName: selectedClient.companyName || selectedClient.fantasyName,
          clientType: selectedClient.prioritizationMatrix,
          salespersonName: selectedClient.salespersonName,
          evaluatorName: currentUser.full_name,
          evaluatorNickname: currentUser.apelido || currentUser.nickname,
          evaluatorRole: currentUser.tipo_usuario,
          criteria_results: newCriteriaResults,
        };
      });
    }
  }, [selectedClient, fotografiaSucesso, sortedCriteria, currentUser, setEvaluationData]);

  const handleCriterionToggle = useCallback((criteriaId) => {
    setEvaluationData((prev) => ({
      ...prev,
      criteria_results: prev.criteria_results.map((cr) =>
        cr.criteria_id === criteriaId ? { ...cr, is_completed: !cr.is_completed } : cr
      ),
    }));
  }, [setEvaluationData]);

  const handleMarketPriceChange = useCallback((criteriaId, price) => {
    setEvaluationData((prev) => ({
      ...prev,
      criteria_results: prev.criteria_results.map((cr) =>
        cr.criteria_id === criteriaId ? { ...cr, market_price: price } : cr
      ),
    }));
  }, [setEvaluationData]);

  const handleImageUpload = useCallback(
    async (criteriaId, file) => {
      if (file === null) {
        setEvaluationData((prev) => ({
          ...prev,
          criteria_results: prev.criteria_results.map((cr) =>
            cr.criteria_id === criteriaId ? { ...cr, image_url: null } : cr
          ),
        }));
        return;
      }

      if (typeof file === 'string') {
        setEvaluationData((prev) => ({
          ...prev,
          criteria_results: prev.criteria_results.map((cr) =>
            cr.criteria_id === criteriaId ? { ...cr, image_url: file } : cr
          ),
        }));
        return;
      }

      if (uploadingImage === criteriaId) return;

      setUploadingImage(criteriaId);
      try {
        const compressedFile = await compressImage(file, 1200, 0.75);
        const uploadResult = await UploadFile({ file: compressedFile });
        const finalImageUrl = uploadResult.file_url;

        setEvaluationData((prev) => ({
          ...prev,
          criteria_results: prev.criteria_results.map((cr) =>
            cr.criteria_id === criteriaId ? { ...cr, image_url: finalImageUrl } : cr
          ),
        }));

        toast({ title: 'Foto enviada', description: 'A imagem foi carregada com sucesso' });
      } catch (error) {
        console.error('Erro ao fazer upload:', error);
        toast({ title: 'Erro no upload', description: 'Não foi possível enviar a imagem', variant: 'destructive' });
      } finally {
        setUploadingImage(null);
      }
    },
    [setEvaluationData, uploadingImage, toast]
  );

  const getPillarProgress = useCallback(
    (pillarName) => {
      if (!sortedCriteria.length || !evaluationData.criteria_results.length) {
        return { progress: 0, criteria: [] };
      }
      const sectionCriteria = sortedCriteria.filter((c) => c.pillar === pillarName);
      const totalCriteria = sectionCriteria.length;
      const completedCriteriaCount = sectionCriteria.filter((c) =>
        evaluationData.criteria_results.find((res) => res.criteria_id === c.id)?.is_completed
      ).length;
      const progress = totalCriteria > 0 ? (completedCriteriaCount / totalCriteria) * 100 : 0;

      return {
        progress,
        criteria: sectionCriteria.map((c) => ({
          id: c.id,
          title: c.title,
          weight: c.weight || 1,
          completed: !!evaluationData.criteria_results.find((res) => res.criteria_id === c.id)?.is_completed,
        })),
      };
    },
    [sortedCriteria, evaluationData.criteria_results]
  );

  const progressData = useMemo(() => {
    const data = {};
    SUBPAGES.forEach((section) => {
      data[section] = getPillarProgress(section);
    });
    return data;
  }, [getPillarProgress]);

  const checkCanComplete = useCallback(() => {
    if (!sortedCriteria.length || !evaluationData.criteria_results.length) {
      return { canComplete: true, incompleteCriteria: [] };
    }

    const incompleteCriteria = sortedCriteria.filter((c) => {
      const criteriaEval = evaluationData.criteria_results.find((res) => res.criteria_id === c.id);
      const isCompleted = criteriaEval?.is_completed === true;

      if (isCompleted && c.imageRequired && !criteriaEval?.image_url) {
        return true;
      }

      if (c.pillar === 'PREÇO' && c.linkedPresencaCriteriaId) {
        const presencaEval = evaluationData.criteria_results.find((res) => res.criteria_id === c.linkedPresencaCriteriaId);
        const presencaCompletaComFoto = presencaEval?.is_completed && !!presencaEval?.image_url;
        if (presencaCompletaComFoto) {
          const hasPrice = criteriaEval?.market_price != null && criteriaEval.market_price !== '';
          const hasPrecoPhoto = !!criteriaEval?.image_url;
          if (!hasPrice || !hasPrecoPhoto) return true;
        }
      }

      return false;
    });

    return {
      canComplete: incompleteCriteria.length === 0,
      incompleteCriteria,
    };
  }, [sortedCriteria, evaluationData.criteria_results]);

  const totalProgress = useMemo(() => {
    if (!sortedCriteria.length) return 0;
    const totalCount = sortedCriteria.length;
    if (totalCount === 0) return 0;

    const completedCount = sortedCriteria.filter((c) =>
      evaluationData.criteria_results.find((res) => res.criteria_id === c.id)?.is_completed
    ).length;
    return Math.round((completedCount / totalCount) * 100);
  }, [sortedCriteria, evaluationData.criteria_results]);

  const handleSubmitEvaluation = async () => {
    if (!selectedClient || !currentUser) {
      toast({ title: 'Erro', description: 'Cliente ou usuário não identificado.', variant: 'destructive' });
      return;
    }

    try {
      setIsSubmitting(true);

      const validCriteriaResults = evaluationData.criteria_results.filter((c) => (c.weight || 0) > 0);
      const totalWeight = validCriteriaResults.reduce((sum, c) => sum + (c.weight || 0), 0);
      const weightedScore = validCriteriaResults
        .filter((c) => c.is_completed)
        .reduce((sum, c) => sum + (c.weight || 0), 0);
      const finalScore = totalWeight > 0 ? Math.round((weightedScore / totalWeight) * 100) : 0;

      // Avaliações de Promotor ficam como "Pendente" para auditoria pelo gestor
      const completeEvaluation = {
        ...evaluationData,
        evaluationDate: new Date().toISOString(),
        status: 'Pendente',
        score: finalScore,
        pendingSync: false,
        evaluatorName: currentUser.full_name,
        evaluatorNickname: currentUser.apelido || currentUser.nickname,
        evaluatorRole: currentUser.tipo_usuario,
        evaluationType: 'Promotor',
      };

      const createdEvaluation = await Evaluation.create(completeEvaluation);

      // Update agenda status to "Em Andamento" if agendaId was provided
      if (agendaId && agendaItem) {
        await Agenda.update(agendaId, {
          status: 'Em Andamento',
          evaluationId: createdEvaluation.id,
        });
      }

      toast({
        title: 'Sucesso!',
        description: 'Avaliação finalizada e salva com sucesso.',
        variant: 'default',
      });

      setIsModalOpen(false);
      clearEvaluationData();

      // Check if there are activities for this client
      const customForms = await base44.entities.CustomForm.filter({
        status: 'ativo',
        isPromoterActivity: true,
      });

      if (customForms.length > 0) {
        // Show activities modal
        setActivitiesItem({
          clientId: selectedClient.id,
          clientName: selectedClient.fantasyName,
          revendaId: selectedClient.revendaId,
          state: selectedClient.state,
          evaluationId: createdEvaluation.id,
          agendaId: agendaId,
        });
      } else {
        // No activities, go directly to success screen
        setShowSuccessScreen(true);
      }
    } catch (error) {
      console.error('Erro ao finalizar avaliação:', error);
      toast({
        title: 'Erro ao Finalizar',
        description: error.message || 'Ocorreu um erro ao salvar a avaliação.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleActivitiesClose = () => {
    setActivitiesItem(null);
    setShowSuccessScreen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#2563EB', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <>
      <AnimatePresence>
        {showSuccessScreen && (
          <SuccessTransitionScreen onComplete={() => navigate(createPageUrl('AgendaDeAvaliacao'))} />
        )}
      </AnimatePresence>

      <div className="p-6 sm:p-8 rounded-b-3xl shadow-sm" style={{ background: '#EFF6FF' }}>
         <div className="max-w-7xl mx-auto flex items-center justify-between">
           <div>
             <div className="flex items-center gap-3">
               <div className="p-2 rounded-2xl" style={{ background: '#EFF6FF', borderColor: '#93C5FD', border: '1px solid' }}>
                 <CheckCircle className="w-6 h-6" style={{ color: '#2563EB' }} />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-800">Avaliação do Promotor</h1>
                <p className="text-slate-600 text-sm font-medium">Fotografia de sucesso — Promotor</p>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl('AgendaDeAvaliacao'))}
            style={{ borderColor: '#DBEAFE', color: '#2563EB' }}
            className="rounded-full hover:bg-blue-50 text-xs h-9 px-3"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Voltar
          </Button>
        </div>
      </div>

      <div className="p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-2 text-xs text-green-600 bg-green-50 border border-green-200 rounded-xl px-3 py-2 mb-3">
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>Progresso salvo automaticamente</span>
            </div>

            {selectedClient && <ClientCard client={selectedClient} fds={fotografiaSucesso} />}

            {fotografiaSucesso ? (
              <>
                <div className="mt-6">
                  <EvaluationProgress subpages={SUBPAGES} progressData={progressData} activeSection={currentPillar} />

                  <EvaluationTabs
                    sections={SUBPAGES}
                    activeSection={currentPillar}
                    onChange={(pillar) => {
                      setCurrentPillar(pillar);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />

                  <PillarCriteriaRenderer
                    pillar={currentPillar}
                    sortedCriteria={sortedCriteria}
                    evaluationData={evaluationData}
                    onToggle={handleCriterionToggle}
                    onImageUpload={handleImageUpload}
                    uploadingImage={uploadingImage}
                    onMarketPriceChange={handleMarketPriceChange}
                  />

                  <div className="mt-6 pb-4 flex justify-end">
                    <Button
                      className="bg-green-600 hover:bg-green-700 flex items-center gap-2"
                      size="lg"
                      onClick={() => setIsModalOpen(true)}
                      disabled={isSubmitting}
                    >
                      <CheckCircle className="h-5 w-5" />
                      {isSubmitting ? 'Enviando...' : 'Finalizar Avaliação'}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center p-8 bg-white rounded-lg shadow-md mt-6">
                <p className="text-lg text-red-600 font-semibold">Nenhuma Fotografia de Sucesso encontrada para este cliente.</p>
                <Button onClick={() => navigate(createPageUrl('AgendaDeAvaliacao'))} className="mt-4">
                  Voltar
                </Button>
              </div>
            )}

            {selectedClient && (
              <CompleteEvaluationModal
                isOpen={isModalOpen}
                onOpenChange={setIsModalOpen}
                onConfirm={handleSubmitEvaluation}
                progressData={progressData}
                incompleteItems={checkCanComplete().incompleteCriteria}
                isSubmitting={isSubmitting}
                observations={evaluationData.observations}
                setObservations={(obs) => setEvaluationData((prev) => ({ ...prev, observations: obs }))}
              />
            )}

            {activitiesItem && (
              <PromoterActivitiesModal
                client={{
                  id: activitiesItem.clientId,
                  fantasyName: activitiesItem.clientName,
                  revendaId: activitiesItem.revendaId,
                  state: activitiesItem.state,
                }}
                evaluationId={activitiesItem.evaluationId}
                onClose={handleActivitiesClose}
              />
            )}
          </motion.div>
        </div>
      </div>
    </>
  );
}