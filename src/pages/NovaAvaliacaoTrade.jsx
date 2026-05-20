import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { compressImage } from '@/utils/imageCompression';
const NearbyClientsMap = lazy(() => import('@/components/routes/NearbyClientsMap'));
import { Criteria } from '@/entities/Criteria';
import { Client } from '@/entities/Client';
import { Evaluation } from '@/entities/Evaluation';
import { UploadFile } from '@/integrations/Core';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, ArrowLeft, CheckCircle, Save, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { createPageUrl } from '@/utils';
import { User } from '@/entities/User';
import { FotografiaSucesso } from '@/entities/FotografiaSucesso';
import { useToast } from "@/components/ui/use-toast";
import { useFormPersistence } from '../components/hooks/useFormPersistence';

// Componentes
import ClientSearch from '../components/evaluation/ClientSearch';
import ClientCard from '../components/evaluation/ClientCard';
import EvaluationProgress from '../components/evaluation/EvaluationProgress';
import CriteriaItem from '../components/evaluation/CriteriaItem';
import EvaluationTabs from '../components/evaluation/EvaluationTabs';
import CompleteEvaluationModal from '../components/evaluation/CompleteEvaluationModal';
import SuccessTransitionScreen from '../components/evaluation/SuccessTransitionScreen';
import PillarCriteriaRenderer from '../components/evaluation/PillarCriteriaRenderer';
import MobileGPSCheckin from '../components/mobile/MobileGPSCheckin';
import { Revenda } from '@/entities/Revenda';
import { AnimatePresence } from 'framer-motion';

// Constantes
const SUBPAGES = ["PRESENÇA", "POSICIONAMENTO", "VISIBILIDADE", "PREÇO"];

// Initial state for the evaluation data that will be persisted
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
  evaluationDate: null, // Will be set on submission
  status: 'Pendente', // Will be set on submission
  score: 0, // Will be set on submission
  evaluationType: 'Trade',
  criteria_results: [],
  observations: ''
};


export default function NovaAvaliacaoTrade() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Local states
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [allClients, setAllClients] = useState([]); // Controls the completion modal
  const [isSubmitting, setIsSubmitting] = useState(false); // Controls submission loading state
  const [allFDS, setAllFDS] = useState([]); // Global list of all active Fotografias de Sucesso
  const [currentUser, setCurrentUser] = useState(null); // Current logged-in user
  const [hasRestoredData, setHasRestoredData] = useState(false); // Flag if data was restored from persistence

  // New states for managing evaluation flow and selected entities
  const [selectedClient, setSelectedClient] = useState(null);
  const [fotografiaSucesso, setFotografiaSucesso] = useState(null); // The specific FotografiaSucesso for the client
  const [sortedCriteria, setSortedCriteria] = useState([]); // Filtered and sorted criteria for the current client's FDS
  const [currentPillar, setCurrentPillar] = useState('PRESENÇA'); // Active pillar for navigation
  const [currentStep, setCurrentStep] = useState('select-client'); // 'select-client' or 'evaluation'
  const [uploadingImage, setUploadingImage] = useState(null); // Tracks criteria_id for which an image is being uploaded
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [gpsValidated, setGpsValidated] = useState(false);
  const [gpsRequired, setGpsRequired] = useState(true);
  const [gpsToleranceRadius, setGpsToleranceRadius] = useState(100);
  const [userGpsLocation, setUserGpsLocation] = useState(null);

  // PERSISTÊNCIA AUTOMÁTICA - Salva progresso a cada mudança
  // The key for persistence now depends on the selected client's ID
  const [evaluationData, setEvaluationData, clearEvaluationData] = useFormPersistence(
    `trade_evaluation_${selectedClient?.id || 'temp'}`, // Use a temp key if no client is selected
    initialEvaluationDataState
  );

  // Helper to reset all local states to initial values
  const resetEvaluation = useCallback(() => {
    setSelectedClient(null);
    setFotografiaSucesso(null);
    setSortedCriteria([]);
    setCurrentPillar('PRESENÇA');
    setCurrentStep('select-client');
    setUploadingImage(null);
    setGpsValidated(false);
    setUserGpsLocation(null);
    // clearEvaluationData() will be called after successful submission
  }, []);

  // Normaliza nomes de canal para comparação (remove barras, espaços e lowercase)
  const normalizeChannel = (s) => (s || '').replace(/[\/\-\s]/g, '').toLowerCase();

  // Handle client selection and set up the evaluation for that client
  const handleClientSelect = useCallback(async (client) => {
    if (!client) {
      resetEvaluation();
      clearEvaluationData(); // Reset the entire form if client is cleared
      return;
    }

    setSelectedClient(client);
    
    // Verificar se GPS é obrigatório para a revenda do cliente
    let requireGps = true;
    let tolerance = 100;
    
    if (client.revendaId) {
      try {
        const revenda = await Revenda.get(client.revendaId);
        if (revenda) {
          requireGps = revenda.gpsRequired !== false;
          tolerance = revenda.gpsToleranceRadius || 100;
        }
      } catch (err) {
        console.warn('Erro ao buscar revenda:', err);
      }
    }
    
    setGpsRequired(requireGps);
    setGpsToleranceRadius(tolerance);
    
    // Se cliente não tem GPS cadastrado ou GPS não é obrigatório, pular validação
    const clientHasGps = client.latitude && client.longitude;
    if (!requireGps || !clientHasGps) {
      setGpsValidated(true);
      setCurrentStep('evaluation');
    } else {
      // Mostrar step de validação GPS
      setGpsValidated(false);
      setCurrentStep('gps-validation');
    }

    // Find the relevant Fotografia de Sucesso for the selected client's channel and state
    const fds = allFDS.find(f => normalizeChannel(f.canalNome) === normalizeChannel(client.channel) && f.estado === client.state);

    if (!fds) {
      setFotografiaSucesso(null);
      setSortedCriteria([]);
      toast({
        title: "Erro de Configuração",
        description: `Fotografia de Sucesso não configurada para o canal ${client.channel} no estado ${client.state}.`,
        variant: "destructive",
      });
      return;
    }

    // Carregar critérios sob demanda para a FDS específica (otimização de performance)
    const criteriaForFDS = await Criteria.filter({ fotografiaSucessoId: fds.id });

    // Sort criteria by pillar, then by a defined order
    const sorted = criteriaForFDS.sort((a, b) => {
      if (a.pillar === b.pillar) {
        return (a.order || 0) - (b.order || 0);
      }
      const pilarOrder = {
        "PRESENÇA": 1,
        "POSICIONAMENTO": 2,
        "VISIBILIDADE": 3,
        "PREÇO": 4
      };
      return pilarOrder[a.pillar] - pilarOrder[b.pillar];
    });

    setFotografiaSucesso(fds);
    setSortedCriteria(sorted);

    // After setting selectedClient, fds, and sortedCriteria, the useEffect below will
    // take care of initializing/merging evaluationData.
  }, [allFDS, toast, resetEvaluation, clearEvaluationData]);

  // Callback quando GPS é validado com sucesso
  const handleGpsSuccess = useCallback((data) => {
    setUserGpsLocation(data.userLocation);
    setGpsValidated(true);
    toast({
      title: "Localização confirmada",
      description: `Você está a ${Math.round(data.distance)}m do PDV.`,
    });
    
    // Aguardar um momento e ir para avaliação
    setTimeout(() => {
      setCurrentStep('evaluation');
    }, 1000);
  }, [toast]);



  // Effect to manage evaluationData initialization/merging
  useEffect(() => {
    if (selectedClient && fotografiaSucesso && sortedCriteria.length > 0 && currentUser) {
      // This runs when client, FDS, criteria are available, and potentially after data is loaded from persistence
      setEvaluationData(prev => {
        const existingResultsMap = new Map(
          prev.criteria_results.map(res => [res.criteria_id, res])
        );

        const newCriteriaResults = sortedCriteria.map(criteria => {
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

        // Check if there was persisted data for this client,
        // but only if it's not the initial load and previous clientId was different
        if (prev.clientId !== selectedClient.id && prev.clientId !== null) {
          setHasRestoredData(true);
          toast({
            title: "Progresso da Avaliação Restaurado",
            description: "Continuamos de onde você parou.",
            variant: "info",
            duration: 5000,
          });
        }


        // Ensure metadata is updated based on current selection
        return {
          ...prev, // Keep other persistent data like observations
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
    } else if (!selectedClient && evaluationData.clientId) {
        // If client is cleared, and evaluationData still holds a client, clear it.
        // This handles cases where a client was previously selected and then cleared.
        clearEvaluationData();
        setEvaluationData(initialEvaluationDataState); // Reset to base state for next selection
    }
  }, [selectedClient, fotografiaSucesso, sortedCriteria, currentUser, setEvaluationData, clearEvaluationData, evaluationData.clientId, toast]);


  // Effect to load initial global data (user, FDS, all criteria) and check for persisted form data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        // Buscar usuário primeiro para saber como carregar clientes
        const user = await User.me();
        setCurrentUser(user);

        const userRevendaIds = user.revendaIds || [];

        // Carregar FDS e clientes em paralelo; critérios serão carregados sob demanda por FDS
        const [fdsData, clientsData] = await Promise.all([
          FotografiaSucesso.filter({ status: 'ativo' }),
          user.tipo_usuario === 'Administrador'
            ? Client.list('-created_date', 500)
            : userRevendaIds.length > 0
              ? Promise.all(userRevendaIds.map(rid => Client.filter({ revendaId: rid }))).then(r => r.flat())
              : Client.list()
        ]);

        setAllFDS(fdsData);
        setAllClients(clientsData);

        // Handle client coming from `location.state` using local data (state not yet updated)
        if (location.state?.client && !selectedClient) {
          const client = location.state.client;
          setSelectedClient(client);
          setCurrentStep('evaluation');

          const normalizeChannelLocal = (s) => (s || '').replace(/[\/\-\s]/g, '').toLowerCase();
          const fds = fdsData.find(f => normalizeChannelLocal(f.canalNome) === normalizeChannelLocal(client.channel) && f.estado === client.state);
          if (fds) {
            const criteriaForFDS = await Criteria.filter({ fotografiaSucessoId: fds.id });
            const pilarOrder = { "PRESENÇA": 1, "POSICIONAMENTO": 2, "VISIBILIDADE": 3, "PREÇO": 4 };
            const sorted = criteriaForFDS.sort((a, b) =>
              a.pillar === b.pillar ? (a.order || 0) - (b.order || 0) : pilarOrder[a.pillar] - pilarOrder[b.pillar]
            );
            setFotografiaSucesso(fds);
            setSortedCriteria(sorted);
          } else {
            setFotografiaSucesso(null);
            setSortedCriteria([]);
          }
        }

      } catch (error) {
        console.error("Erro ao carregar dados iniciais:", error);
        toast({ title: "Erro", description: "Não foi possível carregar os dados necessários para a avaliação.", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on component mount

  // Salvar progresso automaticamente quando critérios mudam
  const handleCriterionToggle = useCallback((criteriaId) => {
    setEvaluationData(prev => {
      const updatedCriteriaResults = prev.criteria_results.map(cr =>
        cr.criteria_id === criteriaId ? { ...cr, is_completed: !cr.is_completed } : cr
      );
      return { ...prev, criteria_results: updatedCriteriaResults };
    });
  }, [setEvaluationData]);

  const handleMarketPriceChange = useCallback((criteriaId, price) => {
    setEvaluationData(prev => ({
      ...prev,
      criteria_results: prev.criteria_results.map(cr =>
        cr.criteria_id === criteriaId ? { ...cr, market_price: price } : cr
      )
    }));
  }, [setEvaluationData]);

  const handleImageUpload = useCallback(async (criteriaId, file) => {
    // Se for null, remover a foto
    if (file === null) {
      setEvaluationData(prev => ({
        ...prev,
        criteria_results: prev.criteria_results.map(cr =>
          cr.criteria_id === criteriaId ? { ...cr, image_url: null } : cr
        )
      }));
      return;
    }

    // Se já for uma URL (restaurada do servidor), apenas atualiza
    if (typeof file === 'string') {
      setEvaluationData(prev => ({
        ...prev,
        criteria_results: prev.criteria_results.map(cr =>
          cr.criteria_id === criteriaId ? { ...cr, image_url: file } : cr
        )
      }));
      return;
    }

    // Guard: evitar uploads simultâneos para o mesmo critério
    if (uploadingImage === criteriaId) return;

    setUploadingImage(criteriaId);
    try {
      // Comprime a imagem antes do upload para evitar problemas de memória
      const compressedFile = await compressImage(file, 1200, 0.75);
      const uploadResult = await UploadFile({ file: compressedFile });
      const finalImageUrl = uploadResult.file_url;

      setEvaluationData(prev => ({
        ...prev,
        criteria_results: prev.criteria_results.map(cr =>
          cr.criteria_id === criteriaId ? { ...cr, image_url: finalImageUrl } : cr
        )
      }));

      toast({
        title: "Foto enviada",
        description: "A imagem foi carregada com sucesso",
      });
    } catch (error) {
      console.error("Erro ao fazer upload:", error);
      toast({
        title: "Erro no upload",
        description: "Não foi possível enviar a imagem",
        variant: "destructive"
      });
    } finally {
      setUploadingImage(null);
    }
  }, [setEvaluationData, toast]);

  // Calculates the progress for a given pillar
  const getPillarProgress = useCallback((pillarName) => {
    if (!sortedCriteria.length || !evaluationData.criteria_results.length) {
      return { progress: 0, criteria: [] };
    }
    const sectionCriteria = sortedCriteria.filter(c => c.pillar === pillarName);
    const totalCriteria = sectionCriteria.length;
    const completedCriteriaCount = sectionCriteria.filter(c =>
      evaluationData.criteria_results.find(res => res.criteria_id === c.id)?.is_completed
    ).length;
    const progress = totalCriteria > 0 ? (completedCriteriaCount / totalCriteria) * 100 : 0;

    return {
      progress: progress,
      criteria: sectionCriteria.map(c => ({
        id: c.id,
        title: c.title,
        weight: c.weight || 1,
        completed: !!evaluationData.criteria_results.find(res => res.criteria_id === c.id)?.is_completed
      }))
    };
  }, [sortedCriteria, evaluationData.criteria_results]);

  // Memoized data for the EvaluationProgress component
  const progressData = useMemo(() => {
    const data = {};
    SUBPAGES.forEach(section => {
      data[section] = getPillarProgress(section);
    });
    return data;
  }, [getPillarProgress]);

  // Handles changing the active pillar/section
  const handlePillarChange = useCallback((pillar) => {
    setCurrentPillar(pillar);
    // Usar requestAnimationFrame para evitar layout thrashing
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }, []);

  // Resets the form to its initial empty state
  const handleClearForm = useCallback(() => {
    clearEvaluationData();
    resetEvaluation();
    setHasRestoredData(false);
    toast({ title: "Formulário Limpo", description: "O progresso foi removido.", variant: "success" });
  }, [clearEvaluationData, resetEvaluation, toast]);

  // Checks if the evaluation can be finalized
  // Only blocks if: imageRequired=true but no image uploaded, OR preço vinculado sem preço/foto
  const checkCanComplete = useCallback(() => {
    if (!sortedCriteria.length || !evaluationData.criteria_results.length) {
      return { canComplete: true, incompleteCriteria: [] };
    }

    const incompleteCriteria = sortedCriteria.filter(c => {
      const criteriaEval = evaluationData.criteria_results.find(res => res.criteria_id === c.id);
      const isCompleted = criteriaEval?.is_completed === true;

      // Bloquear apenas se: critério marcado como completo mas sem foto (quando foto é obrigatória)
      if (isCompleted && c.imageRequired && !criteriaEval?.image_url) {
        return true; // inválido: marcou como completo mas sem foto
      }

      // Validação de PREÇO: só exige preço/foto se a PRESENÇA vinculada foi confirmada com foto
      if (c.pillar === 'PREÇO' && c.linkedPresencaCriteriaId) {
        const presencaEval = evaluationData.criteria_results.find(res => res.criteria_id === c.linkedPresencaCriteriaId);
        const presencaCompletaComFoto = presencaEval?.is_completed && !!presencaEval?.image_url;
        if (presencaCompletaComFoto) {
          const hasPrice = criteriaEval?.market_price != null && criteriaEval.market_price !== '';
          const hasPrecoPhoto = !!criteriaEval?.image_url;
          if (!hasPrice || !hasPrecoPhoto) return true; // inválido
        }
      }

      return false; // tudo ok — não preencher é permitido (sem pontuação)
    });

    return {
      canComplete: incompleteCriteria.length === 0,
      incompleteCriteria
    };
  }, [sortedCriteria, evaluationData.criteria_results]);

  // Opens the completion modal
  const handleOpenCompleteModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  // Finalizes and saves the evaluation
  const handleSubmitEvaluation = async () => {
    if (!selectedClient || !currentUser) {
      toast({ title: "Erro", description: "Cliente ou usuário não identificado.", variant: "destructive" });
      return;
    }
    try {
      setIsSubmitting(true);

      const validCriteriaResults = evaluationData.criteria_results.filter(c => (c.weight || 0) > 0);
      const totalWeight = validCriteriaResults.reduce((sum, c) => sum + (c.weight || 0), 0);
      const weightedScore = validCriteriaResults
        .filter(c => c.is_completed)
        .reduce((sum, c) => sum + (c.weight || 0), 0);
      const finalScore = totalWeight > 0 ? Math.round((weightedScore / totalWeight) * 100) : 0;

      // Construct the final evaluation data payload
      // Avaliações Trade ficam como "Pendente" para auditoria pelo gestor antes de computar no ranking
      const completeEvaluation = {
        ...evaluationData,
        evaluationDate: new Date().toISOString(),
        status: 'Pendente',
        score: finalScore,
        pendingSync: false,
        evaluatorName: currentUser.full_name,
        evaluatorNickname: currentUser.apelido || currentUser.nickname,
        evaluatorRole: currentUser.tipo_usuario,
      };

      // Save the evaluation
      await Evaluation.create(completeEvaluation);

      toast({
        title: "Sucesso!",
        description: "Avaliação finalizada e salva com sucesso.",
        variant: "default",
      });

      setIsModalOpen(false); // Close modal
      clearEvaluationData(); // Clear all persisted data after successful submission
      resetEvaluation(); // Clear all local states
      setShowSuccessScreen(true); // Show success transition screen

    } catch (error) {
      console.error("Erro ao finalizar avaliação:", error);
      toast({
        title: "Erro ao Finalizar",
        description: error.message || "Ocorreu um erro ao salvar a avaliação.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false); // Reset submitting state
    }
  };

  // Memoized check for whether each pillar is 100% complete (removido — não é usado em nenhum lugar)

  // Memoized calculation of overall evaluation progress
  const totalProgress = useMemo(() => {
    if (!sortedCriteria.length) return 0;
    const totalCount = sortedCriteria.length;
    if (totalCount === 0) return 0;

    const completedCount = sortedCriteria.filter(c =>
      evaluationData.criteria_results.find(res => res.criteria_id === c.id)?.is_completed
    ).length;
    return Math.round((completedCount / totalCount) * 100);
  }, [sortedCriteria, evaluationData.criteria_results]);

  // Display a loading skeleton while initial data is being fetched
  if (loading) {
    return (
      <div className="p-6 min-h-screen">
        <div className="animate-pulse flex space-x-4 max-w-6xl mx-auto">
        <div className="flex-1 space-y-6 py-1">
          <div className="h-10 bg-slate-200 rounded"></div>
            <div className="h-6 bg-slate-200 rounded w-3/4"></div>
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-4">
                <div className="h-10 bg-slate-200 rounded col-span-2"></div>
                  <div className="h-10 bg-slate-200 rounded col-span-1"></div>
              </div>
              <div className="h-10 bg-slate-200 rounded"></div>
               <div className="h-10 bg-slate-200 rounded w-5/6"></div>
            </div>
            <div className="h-40 bg-slate-200 rounded"></div>
            <div className="h-20 bg-slate-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
    <AnimatePresence>
      {showSuccessScreen && (
        <SuccessTransitionScreen onComplete={() => navigate(createPageUrl('Dashboard'))} />
      )}
    </AnimatePresence>

    <div className="px-6 pt-5 pb-5" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#EFF6FF' }}>
            <CheckCircle className="w-5 h-5" style={{ color: '#2563EB' }} />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight" style={{ color: '#111827', letterSpacing: '-0.02em' }}>Nova Avaliação de Execução</h1>
            <p className="text-xs mt-0.5" style={{ color: '#6B7280' }}>Fotografia de sucesso — <span style={{ color: '#2563EB' }}>Trade</span></p>
          </div>
        </div>
        <Button variant="outline" onClick={() => navigate(createPageUrl('Dashboard'))} className="rounded-full text-xs h-9 px-3" style={{ borderColor: '#E5E7EB', color: '#374151' }}>
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Voltar
        </Button>
      </div>
    </div>

    <div className="p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>

        {hasRestoredData && (currentStep === 'evaluation') && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 bg-[#EFF6FF] border border-[#BFDBFE] text-[#1e40af] p-3 rounded-lg flex items-center gap-3 text-sm"
          >
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <span>Seu progresso anterior foi restaurado.</span>
            <Button
             type="button"
             variant="ghost"
             size="sm"
             className="ml-auto text-[#1e40af] hover:bg-[#BFDBFE]/20 h-auto p-1 text-xs"
             onClick={handleClearForm}
            >
              Limpar e Começar de Novo
            </Button>
          </motion.div>
        )}

        {currentStep === 'select-client' && (
          <div className="max-w-2xl mx-auto">
            {showMapModal && (
              <Suspense fallback={null}>
                <NearbyClientsMap
                  clients={allClients}
                  onSelectClient={(client) => { handleClientSelect(client); setShowMapModal(false); }}
                  onClose={() => setShowMapModal(false)}
                  formTitle="Avaliação de Execução"
                />
              </Suspense>
            )}
            <ClientSearch
              clients={allClients}
              loading={loading}
              onSelectClient={handleClientSelect}
              onOpenMap={() => setShowMapModal(true)}
            />
          </div>
        )}

        {currentStep === 'gps-validation' && selectedClient && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="max-w-lg mx-auto space-y-4"
          >
            <ClientCard client={selectedClient} onClearClient={handleClearForm} />
            
            <div className="bg-white rounded-2xl p-4" style={{ border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EFF6FF' }}>
                  <MapPin className="w-5 h-5" style={{ color: '#2563EB' }} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Validação de Localização</h3>
                  <p className="text-xs text-slate-500">Confirme que você está no ponto de venda</p>
                </div>
              </div>

              <MobileGPSCheckin
                clientLocation={{
                  latitude: selectedClient.latitude,
                  longitude: selectedClient.longitude
                }}
                toleranceRadius={gpsToleranceRadius}
                onCheckinSuccess={handleGpsSuccess}
                autoStart={true}
                showDistanceInfo={true}
              />


            </div>
          </motion.div>
        )}

        {currentStep === 'evaluation' && selectedClient && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="max-w-6xl mx-auto">
            {/* Indicador de Salvamento Automático */}
            <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2 mb-3">
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>Progresso salvo automaticamente</span>
            </div>

            <ClientCard client={selectedClient} fds={fotografiaSucesso} onClearClient={handleClearForm} />

            {fotografiaSucesso ? (
              <>
                <div className="mt-6">
                  <EvaluationProgress
                    subpages={SUBPAGES} // List of pillars/sections
                    progressData={progressData} // Progress for each pillar
                    activeSection={currentPillar} // Currently active pillar
                  />

                  <EvaluationTabs
                    sections={SUBPAGES} // List of pillars/sections for tabs
                    activeSection={currentPillar}
                    onChange={handlePillarChange} // Handler for tab change
                  />

                  {/* Render criteria for the active pillar — memoized para evitar re-renders */}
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
                      onClick={handleOpenCompleteModal}
                      disabled={isSubmitting} // Disable if submission is in progress
                    >
                      <CheckCircle className="h-5 w-5" />
                      {isSubmitting ? "Enviando..." : "Finalizar Avaliação"}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              // Message if no Fotografia de Sucesso found for the selected client
              <div className="text-center p-8 bg-white rounded-lg shadow-md mt-6">
                <p className="text-lg text-red-600 font-semibold">Nenhuma Fotografia de Sucesso encontrada para o canal e estado deste cliente.</p>
                <p className="text-slate-500 mt-2">Verifique as configurações em "Canais & FDS" ou selecione outro cliente.</p>
                <Button onClick={handleClearForm} className="mt-4">
                  Selecionar outro cliente
                </Button>
              </div>
            )}
          </motion.div>
        )}

        {/* CompleteEvaluationModal for final confirmation and observations */}
        {selectedClient && <CompleteEvaluationModal
          isOpen={isModalOpen}
          onOpenChange={setIsModalOpen}
          onConfirm={handleSubmitEvaluation}
          progressData={progressData}
          incompleteItems={checkCanComplete().incompleteCriteria}
          isSubmitting={isSubmitting}
          observations={evaluationData.observations}
          setObservations={(obs) => setEvaluationData(prev => ({ ...prev, observations: obs }))}
        />}
      </motion.div>
      </div>
    </div>
    </>
  );
}