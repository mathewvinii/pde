import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { CustomForm, Evaluation, Client, Revenda } from '@/entities/all';
import { User } from '@/entities/User';
import { useToast } from "@/components/ui/use-toast";
const NearbyClientsMap = lazy(() => import('@/components/routes/NearbyClientsMap'));
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ChevronLeft, Filter, Trash2, Star, Store, User as UserIcon, Tag, Hash, MapPin, Building, Download, Award, FileText, Search, RotateCcw, Map } from 'lucide-react';
import MobileCameraUpload from '@/components/mobile/MobileCameraUpload';
import MobileGPSCheckin from '@/components/mobile/MobileGPSCheckin';
import MobileFormStepper from '@/components/mobile/MobileFormStepper';
import { useMediaQuery } from '@/components/hooks/useMediaQuery';
import { motion, AnimatePresence } from 'framer-motion';
import FormCard from '@/components/routes/FormCard';
import EvaluationTable from '@/components/routes/EvaluationTable';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from "@/components/ui/label";
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { UploadFile } from "@/integrations/Core";
import EvaluationDetailsModal from '@/components/dashboard/EvaluationDetailsModal';
import { exportRotasDiversas } from "@/functions/exportRotasDiversas";

import MobileFilters from '@/components/ui/MobileFilters';
import { useNavigate } from 'react-router-dom';
import { useDataCache } from '@/components/hooks/useDataCache';
import offlineCacheManager from '@/components/utils/offlineCacheManager';
import { Evaluation as EvaluationEntity } from '@/entities/all';

const TABS = { FORMS: 'forms', RECENT: 'recent' };

const ClientCardMemo = React.memo(({ client, onSelectClient, isValidatingGPS }) =>
<div
  className={`bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden ${isValidatingGPS ? 'pointer-events-none opacity-50' : ''}`}
  onClick={() => !isValidatingGPS && onSelectClient(client)}>
  
    <div className="h-1" style={{ background: '#2563EB' }} />
    <div className="p-4">
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EFF6FF' }}>
          <Store className="w-5 h-5" style={{ color: '#2563EB' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <h3 className="font-bold text-slate-800 text-sm leading-tight truncate flex-1">{client.fantasyName}</h3>
            <span className={`flex-shrink-0 text-[9px] font-semibold px-2 py-0.5 rounded-full border ${client.latitude && client.longitude ? 'bg-green-50 text-green-600 border-green-200' : 'bg-amber-50 text-amber-600 border-amber-200'}`}>
              {client.latitude && client.longitude ? 'GPS ✓' : 'Sem GPS'}
            </span>
          </div>
          <div className="space-y-1 text-xs text-slate-500 mb-2.5">
            <div className="flex items-center gap-1.5"><Building className="w-3 h-3 shrink-0" style={{ color: '#60A5FA' }} /><span className="truncate">{client.companyName}</span></div>
            <div className="flex items-center gap-1.5"><Hash className="w-3 h-3 shrink-0" style={{ color: '#60A5FA' }} /><span className="font-medium text-slate-600">{client.codeERP}</span></div>
            <div className="flex items-center gap-1.5"><MapPin className="w-3 h-3 shrink-0" style={{ color: '#60A5FA' }} /><span className="truncate">{client.city} - {client.state}</span></div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="text-[9px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE' }}>{client.channel}</span>
            <span className="text-[9px] font-medium px-2 py-0.5 rounded-full" style={{ background: '#F5F3FF', color: '#7C3AED', border: '1px solid #DDD6FE' }}>{client.resaleName}</span>
          </div>
          {client.salespersonName &&
        <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-500 bg-slate-50 px-2 py-1 rounded-lg">
              <UserIcon className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{client.salespersonName}</span>
            </div>
        }
        </div>
      </div>
    </div>
  </div>
);

const ClientSearch = ({ clients, onSelectClient, isValidatingGPS, onOpenMap }) => {
  const [clientFilters, setClientFilters] = useState({ searchTerm: '', state: '', channel: '', resaleName: '', salespersonName: '' });
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setIsSearching(true);
    const timer = setTimeout(() => {setDebouncedSearchTerm(clientFilters.searchTerm);setIsSearching(false);}, 300);
    return () => {clearTimeout(timer);setIsSearching(false);};
  }, [clientFilters.searchTerm]);

  const handleFilterChange = useCallback((key, value) => {setClientFilters((prev) => ({ ...prev, [key]: value }));}, []);

  const filteredClients = useMemo(() => {
    if (!clients?.length) return [];
    const lowercasedTerm = debouncedSearchTerm.toLowerCase();
    return clients.filter((client) => {
      if (clientFilters.state && client.state !== clientFilters.state) return false;
      if (clientFilters.channel && client.channel !== clientFilters.channel) return false;
      if (clientFilters.resaleName && client.resaleName !== clientFilters.resaleName) return false;
      if (clientFilters.salespersonName && client.salespersonName !== clientFilters.salespersonName) return false;
      if (!lowercasedTerm) return true;
      return (
        client.fantasyName?.toLowerCase().includes(lowercasedTerm) ||
        client.companyName?.toLowerCase().includes(lowercasedTerm) ||
        client.codeERP?.toLowerCase().includes(lowercasedTerm) ||
        client.address?.toLowerCase().includes(lowercasedTerm) ||
        client.city?.toLowerCase().includes(lowercasedTerm) ||
        client.salespersonName?.toLowerCase().includes(lowercasedTerm) ||
        client.resaleName?.toLowerCase().includes(lowercasedTerm));

    });
  }, [clients, debouncedSearchTerm, clientFilters]);

  const displayedClients = useMemo(() => filteredClients.slice(0, 50), [filteredClients]);

  const distinctClientValues = useMemo(() => {
    if (!clients?.length) return { states: [], channels: [], resales: [], salespeople: [] };
    return {
      states: [...new Set(clients.map((c) => c.state).filter(Boolean))].sort(),
      channels: [...new Set(clients.map((c) => c.channel).filter(Boolean))].sort(),
      resales: [...new Set(clients.map((c) => c.resaleName).filter(Boolean))].sort(),
      salespeople: [...new Set(clients.map((c) => c.salespersonName).filter(Boolean))].sort()
    };
  }, [clients]);

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl overflow-hidden" style={{ border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div className="h-1" style={{ background: '#2563EB' }} />
        <div className="p-4">
          <h2 className="text-base font-bold text-slate-800">Selecione um Cliente</h2>
          <p className="text-xs text-slate-500 mt-0.5">Escolha o cliente para responder este formulário</p>
        </div>
      </div>

      {onOpenMap &&
      <button
        onClick={onOpenMap}
        className="w-full flex items-center gap-4 text-white rounded-2xl px-4 py-3.5 active:scale-95 transition-transform"
        style={{ background: '#2563EB', boxShadow: '0 2px 8px rgba(37,99,235,0.25)' }}>
          <div className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center bg-white/20">
             <Map className="w-6 h-6 text-white" />
           </div>
           <div className="text-left flex-1">
             <p className="font-bold text-sm leading-tight">Ver clientes no mapa</p>
             <p className="text-xs mt-0.5 text-white/80">Encontre clientes próximos à sua localização</p>
           </div>
           <div className="flex-shrink-0 text-lg text-white/80">›</div>
        </button>
      }

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, ERP, cidade, vendedor..."
            value={clientFilters.searchTerm}
            onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none bg-slate-50" style={{ '--tw-ring-color': '#2563EB' }} />
          
          {isSearching &&
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-3.5 h-3.5 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#2563EB', borderTopColor: 'transparent' }} />
            </div>
          }
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select value={clientFilters.state} onValueChange={(v) => handleFilterChange('state', v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl border-slate-200 bg-slate-50"><SelectValue placeholder="Estado" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos</SelectItem>
              {distinctClientValues.states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={clientFilters.channel} onValueChange={(v) => handleFilterChange('channel', v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl border-slate-200 bg-slate-50"><SelectValue placeholder="Canal" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos</SelectItem>
              {distinctClientValues.channels.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={clientFilters.resaleName} onValueChange={(v) => handleFilterChange('resaleName', v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl border-slate-200 bg-slate-50"><SelectValue placeholder="Revenda" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todas</SelectItem>
              {distinctClientValues.resales.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={clientFilters.salespersonName} onValueChange={(v) => handleFilterChange('salespersonName', v)}>
            <SelectTrigger className="h-9 text-xs rounded-xl border-slate-200 bg-slate-50"><SelectValue placeholder="Vendedor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>Todos</SelectItem>
              {distinctClientValues.salespeople.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {(clientFilters.searchTerm || clientFilters.state || clientFilters.channel || clientFilters.resaleName || clientFilters.salespersonName) &&
        <button
          onClick={() => setClientFilters({ searchTerm: '', state: '', channel: '', resaleName: '', salespersonName: '' })}
          className="mt-2 w-full flex items-center justify-center gap-1.5 text-xs py-1.5 rounded-xl transition-colors hover:bg-slate-50" style={{ color: '#2563EB' }}>
          
            <RotateCcw className="w-3 h-3" /> Limpar Filtros
          </button>
        }
      </div>

      {filteredClients.length > 0 &&
      <p className="text-xs text-slate-500 px-1">
          {displayedClients.length} de {filteredClients.length} cliente(s)
          {filteredClients.length > 50 && ' (primeiros 50)'}
        </p>
      }

      <div className="space-y-2">
        {displayedClients.length > 0 ?
        displayedClients.map((client) =>
        <ClientCardMemo key={client.id} client={client} onSelectClient={onSelectClient} isValidatingGPS={isValidatingGPS} />
        ) :

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
            <Store className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">Nenhum cliente encontrado.</p>
          </div>
        }
      </div>
    </div>);

};


export default function RotasDiversas() {
  const [activeTab, setActiveTab] = useState(TABS.FORMS);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forms, setForms] = useState([]);
  const [clients, setClients] = useState([]);
  const [recentEvaluations, setRecentEvaluations] = useState([]);
  const [filteredRecentEvaluations, setFilteredRecentEvaluations] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedForm, setSelectedForm] = useState(null);
  const [showClientSelection, setShowClientSelection] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [responses, setResponses] = useState({});
  const [isFormValid, setIsFormValid] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedEvaluationDetails, setSelectedEvaluationDetails] = useState(null);
  const [isValidatingGPS, setIsValidatingGPS] = useState(false);
  const [gpsValidationError, setGpsValidationError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [recentFilters, setRecentFilters] = useState({ startDate: '', endDate: '', formTitle: '', evaluatorName: '', clientName: '' });

  const { toast } = useToast();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 768px)');

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      const pending = await offlineCacheManager.getPendingEvaluations();
      if (pending.length > 0) {
        toast({ title: `Sincronizando ${pending.length} resposta(s) pendente(s)...`, variant: 'default' });
        const result = await offlineCacheManager.autoSync((data) => EvaluationEntity.create(data));
        if (result.synced > 0) {
          toast({ title: `✅ ${result.synced} resposta(s) sincronizada(s) com sucesso!`, variant: 'success' });
          if (currentUser) {
            const evals = await EvaluationEntity.filter({ created_by: currentUser.email }, '-created_date', 20);
            setRecentEvaluations(evals);setFilteredRecentEvaluations(evals);
          }
        }
        const remaining = await offlineCacheManager.getPendingEvaluations();
        setPendingSyncCount(remaining.length);
      }
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    offlineCacheManager.getPendingEvaluations().then((p) => setPendingSyncCount(p.length));
    return () => {window.removeEventListener('online', handleOnline);window.removeEventListener('offline', handleOffline);};
  }, [currentUser, toast]);

  useEffect(() => {
    const shouldHide = showClientSelection && !selectedClient || !!(selectedClient && selectedForm);
    document.body.dataset.hideNavbar = shouldHide ? 'true' : 'false';
    return () => {document.body.dataset.hideNavbar = 'false';};
  }, [showClientSelection, selectedClient, selectedForm]);

  const { data: cachedForms } = useDataCache('cache_forms_ativo', () => CustomForm.filter({ status: 'ativo' }), { ttl: 10 * 60 * 1000, maxItems: 30 });

  const activeFiltersCount = Object.values(recentFilters).filter((v) => v && v !== '').length;
  const activeFiltersArray = Object.entries(recentFilters).filter(([, v]) => v && v !== '').map(([key, value]) => {
    const labels = { startDate: 'Data Inicial', endDate: 'Data Final', formTitle: 'Formulário', evaluatorName: 'Avaliador', clientName: 'Cliente' };
    return { label: labels[key] || key, value };
  });

  const getCurrentPosition = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) {reject(new Error("Geolocalização não suportada."));return;}
    navigator.geolocation.getCurrentPosition(resolve, (e) => reject({ code: e.code, message: e.message }), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180,φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180,Δλ = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const validateClientGPS = async (client) => {
    try {
      setIsValidatingGPS(true);setGpsValidationError(null);
      let revenda = null;
      try {revenda = await Revenda.get(client.revendaId);} catch {setUserLocation(null);return true;}
      if (!revenda?.gpsRequired) {setUserLocation(null);return true;}
      if (!client.latitude || !client.longitude) {
        setGpsValidationError({ message: "Este cliente não possui coordenadas cadastradas. Validação de GPS não pode ser realizada.", showRetry: false });
        return false;
      }
      const position = await getCurrentPosition();
      const { latitude: userLat, longitude: userLon } = position.coords;
      setUserLocation({ latitude: userLat, longitude: userLon });
      const toleranceRadius = revenda.gpsToleranceRadius || 100;
      const distance = calculateDistance(userLat, userLon, client.latitude, client.longitude);
      if (distance > toleranceRadius) {
        setGpsValidationError({ message: `Você deve estar próximo ao cliente. Distância: ${Math.round(distance)}m (máximo: ${toleranceRadius}m)`, showRetry: true });
        return false;
      }
      return true;
    } catch (error) {
      let errorMessage = "Não foi possível validar sua localização.",showRetryButton = true;
      if (error?.code === 1) {errorMessage = "Permissão de localização negada.";showRetryButton = false;} else
      if (error?.code === 2) {errorMessage = "Localização não disponível. Verifique o GPS.";} else
      if (error?.code === 3) {errorMessage = "Tempo limite excedido ao obter localização.";} else
      if (error?.message) {errorMessage = error.message;}
      setGpsValidationError({ message: errorMessage, showRetry: showRetryButton });
      return false;
    } finally {setIsValidatingGPS(false);}
  };

  const processQuestionOptions = (question) => {
    if (question.type === 'checklist_pontuacao' && Array.isArray(question.options)) {
      try {
        return question.options.map((opt) => {
          if (typeof opt === 'string') {try {return JSON.parse(opt);} catch {return { text: opt, score: 0 };}}
          return opt;
        });
      } catch {return [];}
    }
    return question.options || [];
  };

  const loadInitialData = useCallback(async () => {
    try {
      const userData = await User.me();
      setCurrentUser(userData);
      const cachedFormsResult = await offlineCacheManager.getCachedEntity('CUSTOM_FORMS');
      if (cachedFormsResult?.data) {setForms(cachedFormsResult.data.sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999)));setIsLoadingData(false);}
      if (navigator.onLine) {
        const fetchForms = cachedForms ? () => Promise.resolve(cachedForms) : () => CustomForm.filter({ status: 'ativo' });
        const formsData = await fetchForms();
        await offlineCacheManager.cacheEntity('CUSTOM_FORMS', formsData, { silent: true });
        setForms(formsData.sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999)));
        setIsLoadingData(false);
      } else if (!cachedFormsResult?.data) {setIsLoadingData(false);}
      const cachedClientsResult = await offlineCacheManager.getCachedEntity('CLIENTS');
      if (cachedClientsResult?.data) {setClients(cachedClientsResult.data);}
      if (navigator.onLine) {
        const userRevendaIds = userData.revendaIds || [];
        const freshClients = userData.tipo_usuario === 'Administrador' ?
        await Client.list('-created_date', 500) :
        userRevendaIds.length > 0 ?
        (await Promise.all(userRevendaIds.map((rid) => Client.filter({ revendaId: rid })))).flat() :
        [];
        const sortedClients = freshClients.sort((a, b) => (a.fantasyName || '').localeCompare(b.fantasyName || ''));
        setClients(sortedClients);
        await offlineCacheManager.cacheEntity('CLIENTS', sortedClients, { silent: true });
        const evaluationsData = await Evaluation.filter({ created_by: userData.email }, '-created_date', 20);
        setRecentEvaluations(evaluationsData);setFilteredRecentEvaluations(evaluationsData);
      }
    } catch (err) {
      console.error("Erro ao carregar dados:", err);
      setIsLoadingData(false);
      toast({ title: "Erro ao carregar", description: err.message || "Não foi possível carregar os dados", variant: "destructive" });
    }
  }, [cachedForms, toast]);

  useEffect(() => {loadInitialData();}, [loadInitialData]);

  const applyRecentFilters = useCallback(() => {
    let filtered = [...recentEvaluations];
    if (recentFilters.startDate) filtered = filtered.filter((e) => new Date(e.evaluationDate).setHours(0, 0, 0, 0) >= new Date(recentFilters.startDate).setHours(0, 0, 0, 0));
    if (recentFilters.endDate) filtered = filtered.filter((e) => new Date(e.evaluationDate).setHours(23, 59, 59, 999) <= new Date(recentFilters.endDate).setHours(23, 59, 59, 999));
    if (recentFilters.formTitle) filtered = filtered.filter((e) => e.formTitle?.toLowerCase().includes(recentFilters.formTitle.toLowerCase()));
    if (recentFilters.evaluatorName) filtered = filtered.filter((e) => e.evaluatorName?.toLowerCase().includes(recentFilters.evaluatorName.toLowerCase()));
    if (recentFilters.clientName) filtered = filtered.filter((e) => e.clientName?.toLowerCase().includes(recentFilters.clientName.toLowerCase()));
    setFilteredRecentEvaluations(filtered);
  }, [recentEvaluations, recentFilters]);

  const clearRecentFilters = () => setRecentFilters({ startDate: '', endDate: '', formTitle: '', evaluatorName: '', clientName: '' });

  useEffect(() => {applyRecentFilters();}, [applyRecentFilters]);

  const distinctRecentValues = useMemo(() => {
    if (!recentEvaluations?.length) return { formTitles: [], evaluatorNames: [] };
    return {
      formTitles: [...new Set(recentEvaluations.map((e) => e.formTitle).filter(Boolean))].sort(),
      evaluatorNames: [...new Set(recentEvaluations.map((e) => e.evaluatorName).filter(Boolean))].sort()
    };
  }, [recentEvaluations]);

  const handleStartAnswer = (form) => {setSelectedForm(form);setShowClientSelection(true);};

  const handleSelectClient = async (client) => {
    setGpsValidationError(null);
    const gpsValid = await validateClientGPS(client);
    if (!gpsValid) return;
    setSelectedClient(client);setResponses({});setShowClientSelection(false);
  };

  const handleBack = () => {
    setSelectedForm(null);setSelectedClient(null);setShowClientSelection(false);
    setResponses({});setGpsValidationError(null);setUserLocation(null);
  };

  const handleRetryGpsValidation = () => {
    setGpsValidationError(null);
    if (selectedClient) handleSelectClient(selectedClient);else
    handleBack();
  };

  const handleResponseChange = (questionId, answer) => {
    setResponses((prev) => ({ ...prev, [questionId]: { ...prev[questionId], answer } }));
  };

  const handleChecklistResponseChange = (questionId, optionText, isChecked) => {
    setResponses((prev) => {
      const currentAnswer = prev[questionId]?.answer || [];
      const newAnswer = isChecked ? [...currentAnswer, optionText] : currentAnswer.filter((i) => i !== optionText);
      const newConditionalValues = { ...(prev[questionId]?.conditionalValues || {}) };
      if (!isChecked) delete newConditionalValues[optionText];
      return { ...prev, [questionId]: { ...prev[questionId], answer: newAnswer, conditionalValues: newConditionalValues } };
    });
  };

  const handleConditionalValueChange = (questionId, optionText, value) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], conditionalValues: { ...(prev[questionId]?.conditionalValues || {}), [optionText]: value } }
    }));
  };

  const evaluateCondition = (rule, resps) => {
    const dependentAnswer = resps[rule.dependsOnQuestionId]?.answer;
    switch (rule.condition) {
      case 'equals':return Array.isArray(dependentAnswer) ? dependentAnswer.includes(rule.expectedValue) : String(dependentAnswer) === String(rule.expectedValue);
      case 'not_equals':return Array.isArray(dependentAnswer) ? !dependentAnswer.includes(rule.expectedValue) : String(dependentAnswer) !== String(rule.expectedValue);
      case 'contains':return Array.isArray(dependentAnswer) ? dependentAnswer.some((v) => String(v).includes(rule.expectedValue)) : String(dependentAnswer || '').includes(rule.expectedValue);
      case 'not_empty':return Array.isArray(dependentAnswer) ? dependentAnswer.length > 0 : dependentAnswer !== undefined && dependentAnswer !== null && dependentAnswer !== '';
      case 'empty':return Array.isArray(dependentAnswer) ? dependentAnswer.length === 0 : dependentAnswer === undefined || dependentAnswer === null || dependentAnswer === '';
      default:return true;
    }
  };

  const getQuestionState = (question) => {
    if (!question.conditionalRules?.length) return { visible: true, required: question.required };
    let visible = true,required = question.required;
    question.conditionalRules.forEach((rule) => {
      const conditionMet = evaluateCondition(rule, responses);
      if (conditionMet) {
        if (rule.action === 'show') visible = true;
        if (rule.action === 'hide') visible = false;
        if (rule.action === 'make_required') required = true;
        if (rule.action === 'make_optional') required = false;
      } else {
        if (rule.action === 'show') visible = false;
        if (rule.action === 'hide') visible = true;
      }
    });
    return { visible, required };
  };

  useEffect(() => {
    if (selectedForm && Object.keys(responses).length > 0) {
      const allRequiredAnswered = selectedForm.questions.
      filter((q) => {const s = getQuestionState(q);return s.visible && s.required;}).
      every((q) => {
        const response = responses[q.id]?.answer;
        if (q.type === 'checklist_pontuacao') {
          const conditionalValues = responses[q.id]?.conditionalValues || {};
          const processedOptions = processQuestionOptions(q);
          const hasSelected = Array.isArray(response) && response.length > 0;
          const allConditionalFilled = processedOptions.
          filter((opt) => response?.includes(opt.text) && opt.conditionalField).
          every((opt) => conditionalValues[opt.text] && String(conditionalValues[opt.text]).trim() !== '');
          return hasSelected && allConditionalFilled;
        }
        if (Array.isArray(response)) return response.length > 0;
        return !!response || response === false;
      });
      setIsFormValid(allRequiredAnswered);
    } else {setIsFormValid(false);}
  }, [responses, selectedForm]);

  const handleSubmit = async () => {
    if (!isFormValid) {toast({ title: "Validação", description: "Por favor, preencha todos os campos obrigatórios.", variant: "warning" });return;}
    setIsSubmitting(true);
    try {
      let totalScore = 0;
      const customFormResponses = Object.entries(responses).map(([questionId, resp]) => {
        const question = selectedForm.questions.find((q) => q.id === questionId);
        let answerText = '';
        if (question?.type === 'checklist_pontuacao') {
          const processedOptions = processQuestionOptions(question);
          const selectedOptionsTexts = Array.isArray(resp.answer) ? resp.answer : [];
          answerText = selectedOptionsTexts.join(', ');
          totalScore += processedOptions.filter((opt) => selectedOptionsTexts.includes(opt.text)).reduce((sum, opt) => sum + (parseFloat(opt.score) || 0), 0);
        } else {
          answerText = resp.answer !== undefined && resp.answer !== null ? String(resp.answer) : '';
        }
        const conditionalResponses = [];
        if (resp.conditionalValues) {
          for (const [optionText, value] of Object.entries(resp.conditionalValues)) {
            if (value) conditionalResponses.push({ optionText, value, fieldType: 'textarea' });
          }
        }
        return { questionId, question_text: question?.text || 'Pergunta não encontrada', answer: answerText, photoUrl: resp.photoUrl || '', conditionalResponses };
      });
      const newEvaluationData = {
        evaluationDate: new Date().toISOString(), state: selectedClient.state, resaleName: selectedClient.resaleName,
        channel: selectedClient.channel, clientName: selectedClient.fantasyName, clientId: selectedClient.id,
        clientLatitude: selectedClient.latitude || userLocation?.latitude || null,
        clientLongitude: selectedClient.longitude || userLocation?.longitude || null,
        evaluatorName: currentUser?.full_name, evaluatorNickname: currentUser?.apelido || currentUser?.nickname, salespersonName: selectedClient.salespersonName || 'N/A',
        status: 'Enviada', evaluationType: 'Custom', formId: selectedForm.id, formTitle: selectedForm.title,
        custom_form_responses: customFormResponses, score: totalScore, evaluatorLocation: userLocation || null,
        created_by: currentUser.email
      };
      if (!navigator.onLine) {
        await offlineCacheManager.savePendingEvaluation(newEvaluationData);
        const pending = await offlineCacheManager.getPendingEvaluations();
        setPendingSyncCount(pending.length);
        toast({ title: "📥 Salvo offline!", description: "Será enviado automaticamente ao reconectar.", variant: 'default' });
      } else {
        await Evaluation.create(newEvaluationData);
        toast({ title: "Sucesso!", description: `Formulário "${selectedForm.title}" enviado para "${selectedClient.fantasyName}".`, variant: "success" });
        const evals = await Evaluation.filter({ created_by: currentUser.email }, '-created_date', 20);
        setRecentEvaluations(evals);setFilteredRecentEvaluations(evals);
      }
      handleBack();
    } catch (error) {
      toast({ title: "Erro", description: `Falha ao enviar: ${error.message || 'Erro desconhecido'}`, variant: "destructive" });
    } finally {setIsSubmitting(false);}
  };

  const handleViewDetails = (evaluation) => {setSelectedEvaluationDetails(evaluation);setIsDetailsModalOpen(true);};

  const handleExportPDF = async () => {
    try {
      setIsLoadingData(true);
      const { data } = await exportRotasDiversas({ evaluations: filteredRecentEvaluations, filters: recentFilters });
      const blob = new Blob([data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;a.download = `rotas_diversas_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);a.click();window.URL.revokeObjectURL(url);a.remove();
      toast({ title: "Sucesso!", description: "Relatório PDF exportado com sucesso!", variant: "success" });
    } catch (error) {
      toast({ title: "Erro", description: "Não foi possível exportar o relatório PDF.", variant: "destructive" });
    } finally {setIsLoadingData(false);}
  };

  if (isLoadingData && !currentUser) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="h-12 w-12 text-[#2563EB] animate-spin" /></div>;
  }

  if (selectedForm) {
    if (isLoadingData) {
      return (
        <div className="p-4 md:p-6 flex items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin" style={{ color: '#2563EB' }} />
          <p className="ml-4 text-slate-700">Carregando...</p>
        </div>);

    }

    if (showClientSelection && !selectedClient) {
      return (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="px-3 py-4 md:p-6">
          {showMapModal &&
          <Suspense fallback={null}>
              <NearbyClientsMap clients={clients} onSelectClient={handleSelectClient} onClose={() => setShowMapModal(false)} formTitle={selectedForm?.title} />
            </Suspense>
          }
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-lg md:text-3xl font-bold text-slate-900 tracking-tight leading-tight">Selecionar Cliente</h1>
              <p className="text-slate-500 text-xs mt-0.5">{selectedForm?.title}</p>
            </div>
            <Button variant="outline" onClick={handleBack} className="rounded-full border-slate-200 text-slate-600 hover:text-slate-900 text-xs h-8 px-3">
              <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Voltar
            </Button>
          </div>
          {(isValidatingGPS || gpsValidationError) &&
          <div className="max-w-2xl mx-auto mb-4">
              <MobileGPSCheckin
              clientLocation={null} toleranceRadius={100} autoStart={isValidatingGPS}
              onCheckinSuccess={(data) => {setUserLocation({ latitude: data.userLocation.latitude, longitude: data.userLocation.longitude });setIsValidatingGPS(false);setGpsValidationError(null);}}
              onCheckinError={(error) => {setGpsValidationError({ message: error.message, showRetry: true });setIsValidatingGPS(false);}} />
            
              {gpsValidationError &&
            <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" onClick={handleRetryGpsValidation} className="text-red-600 border-red-300 hover:bg-red-100 rounded-xl">Tentar Novamente</Button>
                  <Button variant="ghost" size="sm" onClick={() => {setGpsValidationError(null);handleBack();}} className="text-slate-600 hover:bg-slate-100 rounded-xl">Voltar</Button>
                </div>
            }
            </div>
          }
          <div className="max-w-2xl mx-auto">
            <ClientSearch clients={clients} onSelectClient={handleSelectClient} isValidatingGPS={isValidatingGPS} onOpenMap={() => setShowMapModal(true)} />
          </div>
        </motion.div>);

    }

    if (isMobile) {
      return (
        <MobileFormStepper
          questions={selectedForm.questions}
          responses={responses}
          onResponseChange={handleResponseChange}
          onChecklistChange={handleChecklistResponseChange}
          onConditionalValueChange={handleConditionalValueChange}
          onPhotoUpload={(questionId, url) => {setResponses((prev) => ({ ...prev, [questionId]: { ...prev[questionId], photoUrl: url } }));}}
          processQuestionOptions={processQuestionOptions}
          isFormValid={isFormValid}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          onBack={handleBack}
          clientName={selectedClient.fantasyName}
          formTitle={selectedForm.title}
          clientData={selectedClient} />);


    }

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 md:p-6">
        <Button onClick={handleBack} variant="outline" className="mb-6 hover:bg-white/80">
          <ChevronLeft className="w-4 h-4 mr-2" /> Voltar
        </Button>

        <div className="rounded-xl mb-6" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
          <div className="p-5">
            <h2 className="text-base font-bold text-[#111827] mb-4 flex items-center gap-2">
              <Store className="w-4 h-4 text-[#2563EB]" /> Resumo do Ponto de Venda
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              {[
              { icon: Building, label: 'Razão Social', value: selectedClient.companyName },
              { icon: Store, label: 'Nome Fantasia', value: selectedClient.fantasyName },
              { icon: UserIcon, label: 'Vendedor', value: selectedClient.salespersonName || 'N/A' },
              { icon: Tag, label: 'Canal', value: selectedClient.channel },
              { icon: Hash, label: 'Código ERP', value: selectedClient.codeERP },
              { icon: MapPin, label: 'Endereço', value: `${selectedClient.address}, ${selectedClient.city} - ${selectedClient.state}`, span: true }].
              map(({ icon: Icon, label, value, span }) =>
              <div key={label} className={`rounded-lg p-3 ${span ? 'md:col-span-full lg:col-span-1' : ''}`} style={{ background: '#F5F7FA', border: '1px solid #E5E7EB' }}>
                  <div className="flex items-center gap-2 mb-1 text-[#6B7280]"><Icon className="w-3.5 h-3.5" /><span className="font-medium text-xs">{label}</span></div>
                  <p className="text-[#111827] text-sm font-medium">{value}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <Card className="bg-white/95 backdrop-blur-sm shadow-xl rounded-2xl border border-slate-200/50">
          <CardHeader className="border-b border-slate-100 rounded-t-2xl">
            <CardTitle className="text-xl font-bold text-slate-800">{selectedForm.title}</CardTitle>
            <CardDescription className="text-slate-600">
              Responda às perguntas abaixo para o cliente <strong style={{ color: '#2563EB' }}>{selectedClient.fantasyName}</strong>
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
            {selectedForm.questions.sort((a, b) => a.order - b.order).
            filter((q) => getQuestionState(q).visible).
            map((question, index) => {
              const processedOptions = processQuestionOptions(question);
              const currentResponse = responses[question.id] || {};
              const questionState = getQuestionState(question);

              return (
                <div key={question.id} className="bg-slate-50/70 backdrop-blur-sm rounded-xl p-5 border border-slate-200/70 hover:bg-slate-50 transition-colors">
                    <div className="flex items-start gap-3 mb-4">
                      <div className="text-white text-sm font-semibold px-3 py-1.5 rounded-full min-w-[32px] text-center" style={{ background: '#2563EB' }}>
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-800 text-base leading-relaxed">{question.text}</h3>
                        {question.description && <p className="text-sm text-slate-600 mt-1 leading-relaxed">{question.description}</p>}
                        {questionState.required &&
                      <span className="inline-flex items-center gap-1 text-xs text-red-600 mt-2 font-medium">
                            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> Obrigatório
                          </span>
                      }
                      </div>
                    </div>

                    <div className="ml-11">
                      {question.type === 'texto_curto' &&
                    <Input value={currentResponse.answer || ''} onChange={(e) => handleResponseChange(question.id, e.target.value)} placeholder="Digite sua resposta..." className="bg-white/80 border-slate-300 focus:border-[#2563EB]" />
                    }
                      {question.type === 'texto_longo' &&
                    <Textarea value={currentResponse.answer || ''} onChange={(e) => handleResponseChange(question.id, e.target.value)} placeholder="Digite sua resposta..." className="bg-white/80 border-slate-300 focus:border-[#2563EB] min-h-[100px] resize-none" />
                    }
                      {question.type === 'select' &&
                    <Select value={currentResponse.answer || ''} onValueChange={(value) => handleResponseChange(question.id, value)}>
                          <SelectTrigger className="bg-white/80 border-slate-300"><SelectValue placeholder="Selecione uma opção..." /></SelectTrigger>
                          <SelectContent>{question.options?.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent>
                        </Select>
                    }
                      {(question.type === 'multi_select' || question.type === 'checklist') &&
                    <div className="space-y-3">
                            {question.options?.map((option) =>
                      <div key={option} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/80 transition-all duration-200">
                              <Checkbox
                          id={`${question.id}-${option}`}
                          checked={currentResponse.answer?.includes(option) || false}
                          onCheckedChange={(checked) => {
                            const currentAnswer = currentResponse.answer || [];
                            handleResponseChange(question.id, checked ? [...currentAnswer, option] : currentAnswer.filter((i) => i !== option));
                          }}
                          className="border-slate-400 data-[state=checked]:bg-[#2563EB]" />
                        
                              <Label htmlFor={`${question.id}-${option}`} className="text-sm text-slate-700 cursor-pointer">{option}</Label>
                            </div>
                      )}
                        </div>
                    }
                      {question.type === 'checklist_pontuacao' &&
                    <div className="space-y-4">
                          <div className="text-xs text-slate-600 mb-3 font-medium">Marque as opções aplicáveis:</div>
                          {processedOptions?.map((option, optIndex) => {
                        const isSelected = (currentResponse.answer || []).includes(option.text);
                        return (
                          <div key={`${question.id}-${optIndex}`} className="space-y-3">
                                <div className="flex items-center justify-between p-4 bg-white/60 border border-slate-200 rounded-lg hover:bg-white/95 transition-all duration-200">
                                  <div className="flex items-center space-x-3">
                                    <Checkbox
                                  id={`${question.id}-${optIndex}`}
                                  checked={isSelected}
                                  onCheckedChange={(checked) => handleChecklistResponseChange(question.id, option.text, checked)}
                                  className="border-slate-400 data-[state=checked]:bg-[#2563EB]" />

                                    <Label htmlFor={`${question.id}-${optIndex}`} className="text-sm font-medium cursor-pointer text-slate-700">{option.text}</Label>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-500 font-medium">Pontos:</span>
                                    <span className="text-white text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: '#2563EB' }}>{option.score}</span>
                                  </div>
                                </div>
                                {isSelected && option.conditionalField &&
                            <div className="ml-8 p-4 bg-amber-50/80 border border-amber-200/60 rounded-lg">
                                    <Label htmlFor={`cond-${question.id}-${optIndex}`} className="text-sm font-medium text-amber-800 mb-2 block">Informação adicional para "{option.text}":</Label>
                                    <Textarea
                                id={`cond-${question.id}-${optIndex}`}
                                placeholder="Forneça mais detalhes..."
                                value={currentResponse.conditionalValues?.[option.text] || ''}
                                onChange={(e) => handleConditionalValueChange(question.id, option.text, e.target.value)}
                                className="bg-white/80 border-amber-300 focus:border-amber-500 min-h-[80px] resize-none" />
                              
                                  </div>
                            }
                              </div>);

                      })}
                          {processedOptions?.length > 0 &&
                      <div className="mt-4 p-3 rounded-lg" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                              <div className="text-sm text-blue-700 font-medium">
                                Pontuação desta pergunta: <span className="font-bold">{processedOptions.filter((opt) => (currentResponse.answer || []).includes(opt.text)).reduce((sum, opt) => sum + (parseFloat(opt.score) || 0), 0)}</span>
                                {' '}/ <span className="font-bold">{processedOptions.reduce((sum, opt) => sum + (parseFloat(opt.score) || 0), 0)}</span> pontos
                              </div>
                            </div>
                      }
                        </div>
                    }
                      {question.type === 'boolean' &&
                    <div className="space-y-3">
                          {[{ value: true, label: 'Sim' }, { value: false, label: 'Não' }].map(({ value, label }) =>
                      <div key={label} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/60 transition-colors">
                              <input type="radio" id={`${question.id}-${label}`} name={question.id} checked={currentResponse.answer === value} onChange={() => handleResponseChange(question.id, value)} className="text-[#2563EB] focus:ring-[#2563EB]" />
                              <Label htmlFor={`${question.id}-${label}`} className="text-sm text-slate-700 cursor-pointer">{label}</Label>
                            </div>
                      )}
                        </div>
                    }
                      {question.type === 'number' &&
                    <Input type="number" value={currentResponse.answer || ''} onChange={(e) => handleResponseChange(question.id, Number(e.target.value))} placeholder="Digite um número..." className="bg-white/80 border-slate-300 focus:border-[#2563EB]" />
                    }
                      {question.type === 'date' &&
                    <Input type="date" value={currentResponse.answer || ''} onChange={(e) => handleResponseChange(question.id, e.target.value)} className="bg-white/80 border-slate-300 focus:border-[#2563EB]" />
                    }
                      {question.type === 'rating_stars' &&
                    <div className="flex items-center space-x-2">
                          {[1, 2, 3, 4, 5].map((star) =>
                      <Star
                        key={star}
                        className={`w-8 h-8 cursor-pointer transition-colors ${star <= (currentResponse.answer || 0) ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300 hover:text-yellow-300'}`}
                        onClick={() => handleResponseChange(question.id, star)} />

                      )}
                          <span className="ml-3 text-sm text-slate-600 font-medium">({currentResponse.answer || 0}/5)</span>
                        </div>
                    }
                      {question.type === 'rating_scale' &&
                    <div className="space-y-3">
                          <input type="range" min="1" max="10" value={currentResponse.answer || 1} onChange={(e) => handleResponseChange(question.id, Number(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer" />
                          <div className="flex justify-between text-sm text-slate-600">
                            <span>1</span><span className="font-medium">Valor: {currentResponse.answer || 1}</span><span>10</span>
                          </div>
                        </div>
                    }
                      {question.type === 'photo' &&
                    <MobileCameraUpload
                      currentPhotoUrl={currentResponse.photoUrl}
                      onUploadComplete={(url) => {setResponses((prev) => ({ ...prev, [question.id]: { ...prev[question.id], photoUrl: url } }));}}
                      required={question.required}
                      label="Adicionar Foto" />

                    }
                    </div>
                  </div>);

            })}
          </CardContent>

          {selectedForm.questions.some((q) => q.type === 'checklist_pontuacao') &&
          <div className="px-6 pb-4">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5 shadow-sm">
                <h4 className="text-lg font-bold text-green-800 mb-2 flex items-center gap-2">
                  <Award className="w-5 h-5" /> Pontuação Total
                </h4>
                <div className="text-3xl font-bold text-green-700 mb-1">
                  {selectedForm.questions.reduce((total, question) => {
                  if (question.type === 'checklist_pontuacao') {
                    const opts = processQuestionOptions(question);
                    const resp = responses[question.id] || {};
                    return total + (opts?.filter((opt) => resp.answer?.includes(opt.text)).reduce((sum, opt) => sum + (parseFloat(opt.score) || 0), 0) || 0);
                  }
                  return total;
                }, 0)} / {selectedForm.maxScore || 0} pontos
                </div>
                <div className="text-sm text-green-600 font-medium">
                  {selectedForm.maxScore > 0 ?
                `${(selectedForm.questions.reduce((total, question) => {
                  if (question.type === 'checklist_pontuacao') {
                    const opts = processQuestionOptions(question);
                    const resp = responses[question.id] || {};
                    return total + (opts?.filter((opt) => resp.answer?.includes(opt.text)).reduce((sum, opt) => sum + (parseFloat(opt.score) || 0), 0) || 0);
                  }
                  return total;
                }, 0) / selectedForm.maxScore * 100).toFixed(1)}% do total` :
                '0%'}
                </div>
              </div>
            </div>
          }

          <CardFooter className="bg-slate-50/50 rounded-b-2xl border-t border-slate-100">
            <Button onClick={handleSubmit} disabled={isSubmitting || !isFormValid} className="px-8 py-2.5 disabled:opacity-50">
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Enviar Respostas
            </Button>
          </CardFooter>
        </Card>
      </motion.div>);

  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="px-4 md:px-6 pt-5 pb-5" style={{ background: '#ffffff', borderBottom: '1px solid #E5E7EB' }}>
        <div className="max-w-7xl mx-auto flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#EFF6FF' }}>
            <FileText className="w-4 h-4" style={{ color: '#2563EB' }} />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight" style={{ color: '#111827', letterSpacing: '-0.02em' }}>Rotas Diversas</h1>
            <p className="text-xs mt-0.5" style={{ color: '#6B7280' }}>Responda formulários nos pontos de venda</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 pb-10">
        {/* Banner offline/sync */}
        {(!isOnline || pendingSyncCount > 0) &&
        <div className={`mb-4 rounded-2xl px-4 py-3 flex items-center gap-3 text-sm font-medium ${!isOnline ? 'bg-amber-50 border border-amber-200 text-amber-800' : 'bg-blue-50 border border-blue-200 text-blue-800'}`}>
            <span className="text-lg">{!isOnline ? '📥' : '🔄'}</span>
            <div className="flex-1 text-xs">
              {!isOnline ? 'Você está offline. Os formulários serão enviados ao reconectar.' : `${pendingSyncCount} resposta(s) pendente(s) de sincronização.`}
            </div>
            {pendingSyncCount > 0 && isOnline &&
          <button
            onClick={async () => {
              const result = await offlineCacheManager.autoSync((data) => EvaluationEntity.create(data));
              if (result.synced > 0) {
                toast({ title: `✅ ${result.synced} resposta(s) sincronizada(s)!`, variant: 'success' });
                if (currentUser) {
                  const evals = await Evaluation.filter({ created_by: currentUser.email }, '-created_date', 20);
                  setRecentEvaluations(evals);setFilteredRecentEvaluations(evals);
                }
              }
              const remaining = await offlineCacheManager.getPendingEvaluations();
              setPendingSyncCount(remaining.length);
            }}
            className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-xl hover:bg-blue-700 transition-colors flex-shrink-0 font-semibold">
            
                Sincronizar
              </button>
          }
          </div>
        }

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border border-slate-200 p-1 rounded-full h-9 inline-flex gap-0.5 shadow-sm mb-5 mt-2">
          <TabsTrigger value={TABS.FORMS} className="data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-[11px] md:text-sm px-4 text-slate-500 font-semibold">Formulários</TabsTrigger>
          <TabsTrigger value={TABS.RECENT} className="data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-sm rounded-full text-[11px] md:text-sm px-4 text-slate-500 font-semibold">Respostas Recentes</TabsTrigger>
        </TabsList>

        <TabsContent value={TABS.FORMS}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
            {forms.length > 0 ?
              forms.map((form, index) =>
              <motion.div key={form.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: index * 0.04 }}>
                  <FormCard form={form} onAnswer={handleStartAnswer} />
                </motion.div>
              ) :

              !isLoadingData &&
              <div className="col-span-full bg-white rounded-2xl border border-slate-100 shadow-sm py-14 text-center">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#EFF6FF' }}>
                    <FileText className="w-7 h-7" style={{ color: '#BFDBFE' }} />
                  </div>
                  <p className="text-slate-600 text-sm font-medium">Nenhum formulário ativo</p>
                  <p className="text-slate-400 text-xs mt-1">Verifique o Gestor de Formulários ou contate um administrador.</p>
                </div>

              }
          </div>
        </TabsContent>

        <TabsContent value={TABS.RECENT}>
          {/* Filtros mobile */}
          <div className="md:hidden">
            <MobileFilters activeFiltersCount={activeFiltersCount} activeFilters={activeFiltersArray} onClearAll={clearRecentFilters} onApply={() => {}} title="Filtros de Respostas">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="mobile-startDate">Data Inicial</Label>
                  <Input id="mobile-startDate" type="date" value={recentFilters.startDate} onChange={(e) => setRecentFilters((prev) => ({ ...prev, startDate: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="mobile-endDate">Data Final</Label>
                  <Input id="mobile-endDate" type="date" value={recentFilters.endDate} onChange={(e) => setRecentFilters((prev) => ({ ...prev, endDate: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="mobile-formTitle">Formulário</Label>
                  <Select value={recentFilters.formTitle || 'all'} onValueChange={(value) => setRecentFilters((prev) => ({ ...prev, formTitle: value === 'all' ? '' : value }))}>
                    <SelectTrigger id="mobile-formTitle" className="mt-1"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      {distinctRecentValues.formTitles.map((title) => <SelectItem key={title} value={title}>{title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="mobile-evaluatorName">Avaliador</Label>
                  <Select value={recentFilters.evaluatorName || 'all'} onValueChange={(value) => setRecentFilters((prev) => ({ ...prev, evaluatorName: value === 'all' ? '' : value }))}>
                    <SelectTrigger id="mobile-evaluatorName" className="mt-1"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      {distinctRecentValues.evaluatorNames.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="mobile-clientName">Cliente</Label>
                  <Input id="mobile-clientName" placeholder="Buscar cliente..." value={recentFilters.clientName} onChange={(e) => setRecentFilters((prev) => ({ ...prev, clientName: e.target.value }))} className="mt-1" />
                </div>
              </div>
            </MobileFilters>
          </div>

          {/* Filtros desktop */}
          <Card className="mb-5 hidden md:block rounded-2xl border border-slate-200 shadow-sm">
            <CardHeader className="px-5 py-3.5 border-b border-slate-100">
              <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#2563EB]" /> Filtros
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
                <div>
                  <Label htmlFor="startDate" className="text-xs text-slate-600 block mb-1.5 font-medium">Data Inicial</Label>
                  <Input id="startDate" type="date" value={recentFilters.startDate} onChange={(e) => setRecentFilters((prev) => ({ ...prev, startDate: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <Label htmlFor="endDate" className="text-xs text-slate-600 block mb-1.5 font-medium">Data Final</Label>
                  <Input id="endDate" type="date" value={recentFilters.endDate} onChange={(e) => setRecentFilters((prev) => ({ ...prev, endDate: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <Label htmlFor="formTitle" className="text-xs text-slate-600 block mb-1.5 font-medium">Formulário</Label>
                  <Select value={recentFilters.formTitle} onValueChange={(value) => setRecentFilters((prev) => ({ ...prev, formTitle: value === 'null' ? '' : value }))}>
                    <SelectTrigger id="formTitle" className="h-9 text-xs rounded-xl"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="null">Todos</SelectItem>
                      {distinctRecentValues.formTitles.map((title) => <SelectItem key={title} value={title}>{title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="evaluatorName" className="text-xs text-slate-600 block mb-1.5 font-medium">Avaliador</Label>
                  <Select value={recentFilters.evaluatorName} onValueChange={(value) => setRecentFilters((prev) => ({ ...prev, evaluatorName: value === 'null' ? '' : value }))}>
                    <SelectTrigger id="evaluatorName" className="h-9 text-xs rounded-xl"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="null">Todos</SelectItem>
                      {distinctRecentValues.evaluatorNames.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="clientName" className="text-xs text-slate-600 block mb-1.5 font-medium">Cliente</Label>
                  <Input id="clientName" placeholder="Buscar cliente..." value={recentFilters.clientName} onChange={(e) => setRecentFilters((prev) => ({ ...prev, clientName: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
              </div>
              <div className="flex justify-between gap-2">
                <Button variant="outline" onClick={clearRecentFilters} className="h-9 text-xs rounded-xl text-slate-600 hover:bg-slate-50">
                  <Trash2 className="w-3 h-3 mr-1" /> Limpar
                </Button>
                <Button onClick={handleExportPDF} disabled={isLoadingData} className="h-9 text-xs rounded-xl">
                  {isLoadingData ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Download className="w-3 h-3 mr-1" />}
                  Exportar PDF
                </Button>
              </div>
            </CardContent>
          </Card>

          <EvaluationTable evaluations={filteredRecentEvaluations} onViewDetails={handleViewDetails} isCustomFormResponseList={true} />
        </TabsContent>
      </Tabs>
      </div>

      <EvaluationDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title={`Detalhes: ${selectedEvaluationDetails?.formTitle || 'Formulário'}`}
        evaluation={selectedEvaluationDetails}
        isSingleView={true} />
      
    </div>);

}