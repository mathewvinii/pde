import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"; // Removido CardFooter
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FotografiaSucesso } from "@/entities/FotografiaSucesso";
import { Canal } from "@/entities/Canal";
import { Criteria } from "@/entities/Criteria";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Edit, ChevronDown, ChevronRight, MapPin, LayoutGrid, ArrowRight, AlertTriangle, Settings, CheckCircle, XCircle, FileSpreadsheet, BarChart3, Sparkles, Trash2, Copy, Table2, LayoutList } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import FotografiaSucessoFormModal from '../components/fds/FotografiaSucessoFormModal';
import FDSCriteriosEditorModal from '../components/fds/FDSCriteriosEditorModal';
import ImportExportFDSModal from '../components/fds/ImportExportFDSModal';
import ImportarCriteriosExcelModal from '../components/fds/ImportarCriteriosExcelModal';
import FDSProgramaDashboard from '../components/fds/FDSProgramaDashboard';
import FDSTabelaView from '../components/fds/FDSTabelaView';
import ImportarCriteriosPDFModal from '../components/fds/ImportarCriteriosPDFModal';
import { useToast } from "@/components/ui/use-toast";
import Pagination from '../components/shared/Pagination';
import LoadingOverlay from '../components/shared/LoadingOverlay';

const FDS_PAGE_SIZE = 10;

const ESTADOS_BRASILEIROS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

export default function FotografiaDeSucessoPage() {
  const [fdsRecords, setFdsRecords] = useState([]);
  const [canais, setCanais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCanais, setExpandedCanais] = useState({});
  const [canalPages, setCanalPages] = useState({});
  
  const [expandedDashboard, setExpandedDashboard] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showImportExcelModal, setShowImportExcelModal] = useState(false);
  const [showImportPDFModal, setShowImportPDFModal] = useState(false);
  const [editingFds, setEditingFds] = useState(null);
  const [showCriteriosModal, setShowCriteriosModal] = useState(false);
  const [selectedFdsForCriterios, setSelectedFdsForCriterios] = useState(null);
  const [fdsToDelete, setFdsToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [fdsToDuplicate, setFdsToDuplicate] = useState(null);
  const [duplicateEstado, setDuplicateEstado] = useState('');
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  const { toast } = useToast();

  const loadData = useCallback(async (isInitialLoad = false) => {
    if (!isInitialLoad) setLoading(true); // Só mostra loading para recargas, não na inicial
    setError(null);
    try {
      const [fotografias, canaisData] = await Promise.all([
        FotografiaSucesso.list('-created_date'),
        Canal.filter({ status: 'ativo' })
      ]);

      setFdsRecords(fotografias);
      setCanais(canaisData);
      
      // Manter o estado de expansão atual, a menos que seja a carga inicial ou searchTerm mude significativamente
      // A lógica de expandir com base no searchTerm foi removida daqui para evitar loops
      // Ela agora será tratada pelo `visibleCanais` e `useEffect` que observa `searchTerm`

    } catch (err) {
      console.error("Erro ao carregar dados da Fotografia de Sucesso:", err);
      setError("Falha ao carregar os dados. Tente novamente.");
      toast({ title: "Erro de Carregamento", description: err.message, variant: "destructive" });
    } finally {
      if (!isInitialLoad) setLoading(false);
    }
  }, [toast]); // Removido searchTerm e expandedCanais das dependências diretas de loadData

  // Efeito para carga inicial dos dados
  useEffect(() => {
    const initialLoad = async () => {
        setLoading(true);
        await loadData(true); // Passar true para indicar carga inicial
        setLoading(false);
    }
    initialLoad();
  }, [loadData]); // loadData é memorizado e suas dependências são controladas


  // Efeito para expandir canais quando o termo de busca é preenchido e o canal corresponde
  useEffect(() => {
    if (searchTerm && canais.length > 0) {
      const newExpandedState = { ...expandedCanais };
      let changed = false;
      canais.forEach(canal => {
        const canalMatches = canal.nome.toLowerCase().includes(searchTerm.toLowerCase());
        const fdsDoCanal = fdsRecords.filter(fds => 
          fds.canalId === canal.id &&
          (
            fds.estado?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            fds.descricaoGeral?.toLowerCase().includes(searchTerm.toLowerCase())
          )
        );

        if ((canalMatches || fdsDoCanal.length > 0) && !newExpandedState[canal.id]) {
          newExpandedState[canal.id] = true;
          changed = true;
        }
      });
      if (changed) {
        setExpandedCanais(newExpandedState);
      }
    }
  }, [searchTerm, canais, fdsRecords]); // Não incluir expandedCanais aqui para evitar loop


  const toggleCanalExpanded = (canalId) => {
    setExpandedCanais(prev => ({
      ...prev,
      [canalId]: !prev[canalId]
    }));
  };

  const handleSaveFds = async (formData) => {
    if (!formData.canalId || !formData.estado || !formData.descricaoGeral.trim()) {
        toast({ title: "Erro de Validação", description: "Canal, Estado e Descrição são obrigatórios.", variant: "destructive"});
        throw new Error("Campos obrigatórios não preenchidos.");
    }
    try {
      if (editingFds && editingFds.id) {
        await FotografiaSucesso.update(editingFds.id, formData);
        toast({ title: "Sucesso!", description: "Programa FDS atualizado.", variant: "success" });
      } else {
        await FotografiaSucesso.create(formData);
        toast({ title: "Sucesso!", description: "Novo Programa FDS criado.", variant: "success" });
      }
      await loadData(); // Recarregar dados após salvar
    } catch (error) {
      console.error("Erro ao salvar FDS:", error);
      toast({ title: "Erro ao Salvar", description: error.message || "Não foi possível salvar o programa FDS.", variant: "destructive"});
      throw error; 
    }
  };

  const handleDeleteFds = async () => {
    if (!fdsToDelete) return;
    setIsDeleting(true);
    try {
      // Excluir critérios vinculados à FDS
      const criterios = await Criteria.filter({ fotografiaSucessoId: fdsToDelete.id });
      await Promise.all(criterios.map(c => Criteria.delete(c.id)));
      await FotografiaSucesso.delete(fdsToDelete.id);
      toast({ title: "FDS excluída", description: `"${fdsToDelete.descricaoGeral || 'FDS'}" e seus critérios foram removidos.` });
      setFdsToDelete(null);
      loadData();
    } catch (err) {
      console.error("Erro ao excluir FDS:", err);
      toast({ title: "Erro", description: "Não foi possível excluir a FDS.", variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDuplicateFds = async () => {
    if (!fdsToDuplicate || !duplicateEstado) return;
    setIsDuplicating(true);
    try {
      // Criar novo programa FDS com mesmo canal, mas estado diferente
      const { id: _id, created_date, updated_date, created_by, ...fdsData } = fdsToDuplicate;
      const novoFds = await FotografiaSucesso.create({
        ...fdsData,
        estado: duplicateEstado,
        descricaoGeral: fdsData.descricaoGeral ? `${fdsData.descricaoGeral} (${duplicateEstado})` : `FDS ${fdsData.canalNome} - ${duplicateEstado}`,
      });

      // Copiar todos os critérios
      const criterios = await Criteria.filter({ fotografiaSucessoId: fdsToDuplicate.id });
      if (criterios.length > 0) {
        await Promise.all(criterios.map(({ id: _cid, created_date: _cd, updated_date: _ud, created_by: _cb, ...crit }) =>
          Criteria.create({ ...crit, fotografiaSucessoId: novoFds.id })
        ));
      }

      toast({ title: "FDS duplicada!", description: `Criada cópia para o estado ${duplicateEstado} com ${criterios.length} critério(s).`, variant: "success" });
      setFdsToDuplicate(null);
      setDuplicateEstado('');
      loadData();
    } catch (err) {
      console.error("Erro ao duplicar FDS:", err);
      toast({ title: "Erro", description: "Não foi possível duplicar a FDS.", variant: "destructive" });
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleEditCriterios = (fds) => { 
    setSelectedFdsForCriterios(fds);
    setShowCriteriosModal(true);
  };

  const fdsByCanalId = useMemo(() => {
    const grouped = {};
    canais.forEach(canal => { grouped[canal.id] = []; });

    fdsRecords.forEach(fds => {
      if (!fds.canalId || !grouped[fds.canalId]) return;

      // A filtragem por searchTerm é feita em `visibleCanais` agora, aqui agrupamos todos os FDS
      grouped[fds.canalId].push(fds);
    });
    
    Object.keys(grouped).forEach(canalId => {
      grouped[canalId].sort((a, b) => a.estado.localeCompare(b.estado));
    });
    
    return grouped;
  }, [fdsRecords, canais]);

  const visibleCanais = useMemo(() => {
    if (!searchTerm) return canais;
    return canais.filter(canal => {
      const canalMatchesSearch = canal.nome.toLowerCase().includes(searchTerm.toLowerCase());
      const fdsDoCanal = (fdsByCanalId[canal.id] || []).filter(fds => 
          fds.estado?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          fds.descricaoGeral?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return canalMatchesSearch || fdsDoCanal.length > 0;
    });
  }, [canais, searchTerm, fdsByCanalId]);

  const cardVariants = {
    hidden: { opacity: 0, y: 15, scale: 0.98 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3, ease: "easeOut" } },
    exit: { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.2 } }
  };
  const fdsItemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: (i) => ({ opacity: 1, x: 0, transition: { delay: i * 0.05, duration: 0.2 } }),
  };




  return (
    <div className="p-4 md:p-6 min-h-screen" style={{ background: '#F5F7FA' }}>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center">
            <LayoutGrid className="w-8 h-8 mr-3" style={{ color: '#2563EB' }} /> Fotografia de Sucesso
          </h1>
          <p className="text-slate-600 mt-1">Gerencie os programas FDS por canal e estado.</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setShowImportPDFModal(true)}
            className="bg-white hover:bg-violet-50 text-violet-700 border-violet-400 shadow-sm hover:shadow-md transition-all duration-150 ease-in-out py-2.5 px-4 rounded-lg"
          >
            <Sparkles className="w-4 h-4 mr-1.5" /> Importar PDF com IA
          </Button>
          <Button 
            variant="outline" 
            onClick={() => setShowImportExcelModal(true)}
            className="bg-white hover:bg-green-50 text-green-700 border-green-400 shadow-sm hover:shadow-md transition-all duration-150 ease-in-out py-2.5 px-4 rounded-lg"
          >
            <FileSpreadsheet className="w-4 h-4 mr-1.5" /> Importar Critérios Excel
          </Button>
          <Button 
            variant="outline" 
            onClick={() => setShowImportModal(true)}
            className="bg-white hover:bg-slate-50 text-slate-700 border-slate-300 shadow-sm hover:shadow-md transition-all duration-150 ease-in-out py-2.5 px-4 rounded-lg"
          >
            Importar / Exportar
          </Button>
          {/* Toggle de visualização */}
          <div className="flex items-center bg-slate-100 rounded-lg p-1 gap-1">
            <button
              onClick={() => setViewMode('cards')}
              style={viewMode === 'cards' ? { background: '#ffffff', color: '#2563EB', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' } : { color: '#6B7280' }} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all hover:text-slate-700`}
            >
              <LayoutList className="w-4 h-4" /> Cards
            </button>
            <button
              onClick={() => setViewMode('table')}
              style={viewMode === 'table' ? { background: '#ffffff', color: '#2563EB', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' } : { color: '#6B7280' }} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all hover:text-slate-700`}
            >
              <Table2 className="w-4 h-4" /> Tabela
            </button>
          </div>

          <Button 
            onClick={() => { setEditingFds(null); setShowAddModal(true); }}
            style={{ background: '#2563EB' }} className="text-white shadow-md hover:shadow-lg transition-all duration-200 ease-in-out transform hover:scale-105 focus:ring-2 focus:ring-opacity-50 py-2.5 px-5 rounded-lg hover:opacity-90"
          >
            <Plus className="w-5 h-5 mr-1.5" /> Novo Programa FDS
          </Button>
        </div>
      </header>

      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-md" role="alert">
          <div className="flex items-center"> <AlertTriangle className="h-5 w-5 mr-2" /> <span className="font-semibold">Erro:</span> <span className="ml-1">{error}</span> </div>
        </motion.div>
      )}

      {viewMode === 'cards' && (
        <div className="mb-6 relative">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input
            className="pl-10 bg-white border-slate-300 shadow-sm rounded-lg focus:border-purple-500 focus:ring-1 focus:ring-purple-500 py-2.5"
            placeholder="Buscar por canal, estado ou descrição do programa FDS..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      )}
      
      {loading && (
        <LoadingOverlay message="Carregando programas FDS..." />
      )}

      {/* Vista em Tabela */}
      {!loading && viewMode === 'table' && (
        <FDSTabelaView
          fdsRecords={fdsRecords}
          canais={canais}
          onEdit={(fds) => { setEditingFds(fds); setShowAddModal(true); }}
          onDelete={(fds) => setFdsToDelete(fds)}
          onDuplicate={(fds) => { setFdsToDuplicate(fds); setDuplicateEstado(''); }}
          onEditCriterios={handleEditCriterios}
          onAdd={() => { setEditingFds(null); setShowAddModal(true); }}
        />
      )}

      {!loading && viewMode === 'cards' && <div className="space-y-5">
        {canais.length === 0 ? (
          <Card className="bg-white shadow-xl rounded-xl border border-slate-200">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Settings className="h-16 w-16 text-slate-300 mb-5" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">Nenhum Canal Ativo Cadastrado</h3>
              <p className="text-slate-500 max-w-md mx-auto mb-6">
                Para criar Programas de Fotografia de Sucesso, você primeiro precisa cadastrar Canais Padrão ativos.
              </p>
              <Button asChild className="bg-purple-600 hover:bg-purple-700 text-white py-2.5 px-5 rounded-lg">
                <a href={window.base44_createPageUrl("Canais")}>
                  Ir para Canais <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </CardContent>
          </Card>
        ) : visibleCanais.length === 0 && searchTerm ? (
          <Card className="bg-white shadow-xl rounded-xl border border-slate-200">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Search className="h-16 w-16 text-slate-300 mb-5" />
              <h3 className="text-xl font-semibold text-slate-700">Nenhum resultado encontrado</h3>
              <p className="text-slate-500">Tente ajustar seu termo de busca.</p>
            </CardContent>
          </Card>
        ) : (
          visibleCanais.map(canal => {
            // Filtrar FDS deste canal que correspondem ao searchTerm (se houver)
            const fdsDoCanalFiltrados = (fdsByCanalId[canal.id] || []).filter(fds => {
                if (!searchTerm) return true; // Se não há busca, mostrar todos os FDS do canal
                return fds.estado?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       fds.descricaoGeral?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       canal.nome.toLowerCase().includes(searchTerm.toLowerCase()); // Para o caso de busca só pelo nome do canal
            });
            
            return (
             <motion.div key={canal.id} variants={cardVariants} initial="hidden" animate="visible" exit="exit" layout>
              <Card className="bg-white shadow-lg rounded-xl overflow-hidden border border-slate-200 hover:shadow-xl transition-shadow duration-200">
                <div 
                  className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => toggleCanalExpanded(canal.id)}
                  role="button"
                  tabIndex={0}
                  onKeyPress={(e) => e.key === 'Enter' && toggleCanalExpanded(canal.id)}
                  aria-expanded={expandedCanais[canal.id]}
                  aria-controls={`fds-list-${canal.id}`}
                >
                  <div className="flex-1 min-w-0"> {/* min-w-0 para truncar texto corretamente */}
                    <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2.5">
                      <LayoutGrid className="h-5 w-5 text-purple-500 flex-shrink-0" />
                      <span className="truncate" title={canal.nome}>{canal.nome}</span>
                    </CardTitle>
                    {canal.description && (
                      <CardDescription className="mt-1 text-slate-500 text-sm truncate" title={canal.description}>
                        {canal.description}
                      </CardDescription>
                    )}
                  </div>
                  <div className="flex items-center space-x-3 flex-shrink-0 ml-4">
                    <Badge variant="outline" className={`font-medium px-2.5 py-1 text-xs rounded-full ${(fdsByCanalId[canal.id]?.length || 0) > 0 ? 'bg-purple-50 border-purple-300 text-purple-700' : 'bg-slate-100 border-slate-300 text-slate-600'}`}>
                      {(fdsByCanalId[canal.id]?.length || 0)} {(fdsByCanalId[canal.id]?.length || 0) === 1 ? 'programa' : 'programas'}
                    </Badge>
                    <motion.div animate={{ rotate: expandedCanais[canal.id] ? 0 : -90 }}>
                      <ChevronDown className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${expandedCanais[canal.id] ? '' : 'transform -rotate-90'}`} />
                    </motion.div>
                  </div>
                </div>
                
                <AnimatePresence>
                  {expandedCanais[canal.id] && (
                    <motion.div
                      id={`fds-list-${canal.id}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 py-4 bg-slate-50/70 border-t border-slate-200 space-y-3">
                        {(() => {
                          const page = canalPages[canal.id] || 1;
                          const total = fdsDoCanalFiltrados.length;
                          const totalPgs = Math.ceil(total / FDS_PAGE_SIZE);
                          const paginated = fdsDoCanalFiltrados.slice((page - 1) * FDS_PAGE_SIZE, page * FDS_PAGE_SIZE);
                          return (<>
                          {paginated.length > 0 ? paginated.map((fds, index) => (
                          <motion.div 
                            key={fds.id}
                            custom={index}
                            variants={fdsItemVariants}
                            initial="hidden"
                            animate="visible"
                            className="bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-4"
                          >
                            <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                              <div className="space-y-1.5 flex-grow min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Badge className="bg-blue-100 text-blue-700 border-blue-300 px-2 py-0.5 text-xs font-medium rounded-full flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {fds.estado || "Todos"}
                                  </Badge>
                                  <Badge variant="outline" className={`px-2 py-0.5 text-xs font-medium rounded-full flex items-center gap-1 ${
                                    fds.status === 'ativo' 
                                      ? 'bg-green-100 text-green-700 border-green-300' 
                                      : 'bg-red-100 text-red-700 border-red-300'
                                  }`}>
                                    {fds.status === 'ativo' ? <CheckCircle className="w-3 h-3"/> : <XCircle className="w-3 h-3"/>}
                                    {fds.status === 'ativo' ? 'Ativo' : 'Inativo'}
                                  </Badge>
                                </div>
                                <h4 className="font-medium text-slate-800 pt-1 truncate" title={fds.descricaoGeral || `FDS ${fds.canalNome} - ${fds.estado}`}>
                                  {fds.descricaoGeral || `Programa FDS ${fds.canalNome} - ${fds.estado}`}
                                </h4>
                              </div>
                              <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0 w-full sm:w-auto">
                                 <Button 
                                   variant="outline"
                                   size="sm"
                                   onClick={() => setExpandedDashboard(p => ({ ...p, [fds.id]: !p[fds.id] }))}
                                   className={`border-slate-300 hover:bg-slate-100 bg-white shadow-xs w-full sm:w-auto justify-center ${expandedDashboard[fds.id] ? 'text-purple-600 border-purple-300' : 'text-slate-700'}`}
                                 >
                                   <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
                                   Resumo
                                 </Button>
                                 <Button 
                                   variant="outline"
                                   size="sm"
                                   onClick={() => { setEditingFds(fds); setShowAddModal(true); }}
                                   className="text-slate-700 border-slate-300 hover:bg-slate-100 bg-white shadow-xs w-full sm:w-auto justify-center"
                                 >
                                   <Edit className="h-3.5 w-3.5 mr-1.5" />
                                   Editar FDS
                                 </Button>
                                 <Button 
                                   size="sm"
                                   onClick={() => handleEditCriterios(fds)}
                                   className="text-white bg-purple-600 hover:bg-purple-700 shadow-xs w-full sm:w-auto justify-center"
                                 >
                                   Critérios
                                   <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                                 </Button>
                                 <Button 
                                   variant="outline"
                                   size="sm"
                                   onClick={() => { setFdsToDuplicate(fds); setDuplicateEstado(''); }}
                                   className="text-blue-600 border-blue-300 hover:bg-blue-50 shadow-xs w-full sm:w-auto justify-center"
                                   title="Duplicar para outro estado"
                                 >
                                   <Copy className="h-3.5 w-3.5" />
                                 </Button>
                                 <Button 
                                   variant="outline"
                                   size="sm"
                                   onClick={() => setFdsToDelete(fds)}
                                   className="text-red-500 border-red-300 hover:bg-red-50 shadow-xs w-full sm:w-auto justify-center"
                                 >
                                   <Trash2 className="h-3.5 w-3.5" />
                                 </Button>
                               </div>
                              </div>
                              <AnimatePresence>
                               {expandedDashboard[fds.id] && (
                                 <motion.div
                                   initial={{ height: 0, opacity: 0 }}
                                   animate={{ height: 'auto', opacity: 1 }}
                                   exit={{ height: 0, opacity: 0 }}
                                   transition={{ duration: 0.25 }}
                                   className="overflow-hidden mt-3 border-t border-slate-100 pt-3"
                                 >
                                   <FDSProgramaDashboard
                                     programa={fds}
                                     onEditCriterios={() => handleEditCriterios(fds)}
                                   />
                                 </motion.div>
                               )}
                              </AnimatePresence>
                              </motion.div>
                        )) : (
                          <div className="text-center py-4 text-slate-500 text-sm">
                            Nenhum programa FDS cadastrado para este canal{searchTerm ? " com os filtros atuais" : ""}.
                          </div>
                        )}
                        <Pagination
                          currentPage={page}
                          totalPages={totalPgs}
                          onPageChange={p => setCanalPages(prev => ({ ...prev, [canal.id]: p }))}
                          totalItems={total}
                          pageSize={FDS_PAGE_SIZE}
                          itemLabel="programas"
                        />
                        </>);
                        })()}
                        
                        <div className="flex justify-center pt-2">
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingFds({ canalId: canal.id, canalNome: canal.nome, status: 'ativo', estado: '', descricaoGeral: '' });
                              setShowAddModal(true);
                            }}
                            className="border-dashed border-purple-400 hover:border-purple-500 text-purple-600 bg-purple-50 hover:bg-purple-100 shadow-xs"
                          >
                            <Plus className="h-4 w-4 mr-1.5" />
                            Adicionar FDS para {canal.nome}
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
             </motion.div>
            );
          })
        )}
      </div>}

      <FotografiaSucessoFormModal
        isOpen={showAddModal}
        onClose={(reloadData = false) => {
          setShowAddModal(false);
          setEditingFds(null);
          if (reloadData) loadData();
        }}
        onSavePrograma={handleSaveFds}
        programa={editingFds}
        canais={canais}
        estados={ESTADOS_BRASILEIROS}
      />
      
      <FDSCriteriosEditorModal
        isOpen={showCriteriosModal}
        onClose={(reloadData = false) => {
          setShowCriteriosModal(false);
          setSelectedFdsForCriterios(null);
          // Não precisa recarregar loadData aqui, pois critérios não afetam a lista de FDS diretamente.
          // O modal de critérios já trata recarga de seus próprios dados.
        }}
        programa={selectedFdsForCriterios}
      />
      
      <ImportarCriteriosPDFModal
        isOpen={showImportPDFModal}
        onClose={() => setShowImportPDFModal(false)}
        canais={canais}
        onImportSuccess={loadData}
      />

      <ImportarCriteriosExcelModal
        isOpen={showImportExcelModal}
        onClose={() => setShowImportExcelModal(false)}
        canais={canais}
        onImportSuccess={loadData}
      />

      <ImportExportFDSModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        programas={fdsRecords}
      />

      {/* Modal de Duplicação */}
      <Dialog open={!!fdsToDuplicate} onOpenChange={(open) => { if (!open) { setFdsToDuplicate(null); setDuplicateEstado(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Duplicar FDS para outro Estado</DialogTitle>
            <DialogDescription>
              Cria uma cópia de <strong>"{fdsToDuplicate?.descricaoGeral || 'esta FDS'}"</strong> (canal: {fdsToDuplicate?.canalNome}) com todos os seus critérios para um novo estado.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <label className="text-sm font-medium text-slate-700 mb-1.5 block">Selecione o Estado de Destino</label>
            <Select value={duplicateEstado} onValueChange={setDuplicateEstado}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o estado..." />
              </SelectTrigger>
              <SelectContent>
                {ESTADOS_BRASILEIROS.filter(uf => uf !== fdsToDuplicate?.estado).map(uf => (
                  <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setFdsToDuplicate(null); setDuplicateEstado(''); }} disabled={isDuplicating}>
              Cancelar
            </Button>
            <Button onClick={handleDuplicateFds} disabled={!duplicateEstado || isDuplicating} className="bg-blue-600 hover:bg-blue-700 text-white">
              <Copy className="h-4 w-4 mr-1.5" />
              {isDuplicating ? "Duplicando..." : "Duplicar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!fdsToDelete} onOpenChange={(open) => !open && setFdsToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir FDS?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>"{fdsToDelete?.descricaoGeral || 'este programa FDS'}"</strong>? Todos os critérios vinculados também serão removidos. Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={handleDeleteFds}
              disabled={isDeleting}
            >
              {isDeleting ? "Excluindo..." : "Sim, excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}