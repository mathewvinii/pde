import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Search, 
  ClipboardList, 
  Users, 
  User, 
  Building, 
  Package, 
  FileText,
  Shield,
  MapPin,
  Calendar,
  Loader2,
  ArrowRight,
  Command,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Evaluation } from '@/entities/Evaluation';
import { User as UserEntity } from '@/entities/User';
import { TipoUsuario } from '@/entities/TipoUsuario';
import { Client } from '@/entities/Client';
import { Revenda } from '@/entities/Revenda';
import { MaterialMerch } from '@/entities/MaterialMerch';
import { CustomForm } from '@/entities/CustomForm';
import { Tarefa } from '@/entities/Tarefa';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

const SEARCH_CATEGORIES = {
  tarefas: {
    label: 'Tarefas',
    icon: ClipboardList,
    color: 'bg-indigo-100 text-indigo-700',
    page: 'MinhasTarefas'
  },
  evaluations: { 
    label: 'Avaliações', 
    icon: ClipboardList, 
    color: 'bg-purple-100 text-purple-700',
    page: 'Dashboard'
  },
  clients: { 
    label: 'Clientes/PDVs', 
    icon: MapPin, 
    color: 'bg-blue-100 text-blue-700',
    page: 'PontosDeVenda'
  },
  users: { 
    label: 'Usuários', 
    icon: User, 
    color: 'bg-green-100 text-green-700',
    page: 'Usuarios'
  },
  tiposUsuario: { 
    label: 'Tipos de Usuário', 
    icon: Shield, 
    color: 'bg-amber-100 text-amber-700',
    page: 'TiposDeUsuarioEPermissoes'
  },
  revendas: { 
    label: 'Revendas', 
    icon: Building, 
    color: 'bg-cyan-100 text-cyan-700',
    page: 'Revendas'
  },
  materials: { 
    label: 'Materiais', 
    icon: Package, 
    color: 'bg-orange-100 text-orange-700',
    page: 'Materiais'
  },
  forms: { 
    label: 'Formulários', 
    icon: FileText, 
    color: 'bg-pink-100 text-pink-700',
    page: 'GestorDeFormularios'
  }
};

export default function GlobalSearch({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({});
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);
  const inputRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  // Carregar buscas recentes do localStorage
  useEffect(() => {
    const saved = localStorage.getItem('globalSearchRecent');
    if (saved) {
      setRecentSearches(JSON.parse(saved).slice(0, 5));
    }
  }, []);

  // Focar no input ao abrir
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    if (!isOpen) {
      setQuery('');
      setResults({});
      setSelectedCategory(null);
    }
  }, [isOpen]);

  // Salvar busca recente
  const saveRecentSearch = (searchQuery) => {
    if (!searchQuery.trim()) return;
    const updated = [searchQuery, ...recentSearches.filter(s => s !== searchQuery)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('globalSearchRecent', JSON.stringify(updated));
  };

  // Função de busca com debounce
  const performSearch = useCallback(async (searchQuery) => {
    if (!searchQuery || searchQuery.length < 2) {
      setResults({});
      return;
    }

    setIsSearching(true);
    const lowerQuery = searchQuery.toLowerCase();

    try {
      const [evaluations, clients, users, tiposUsuario, revendas, materials, forms, tarefas] = await Promise.all([
        Evaluation.list('-created_date', 100),
        Client.list(),
        UserEntity.list(),
        TipoUsuario.list(),
        Revenda.list(),
        MaterialMerch.list(),
        CustomForm.list(),
        Tarefa.list('-created_date', 100)
      ]);

      const searchResults = {
        tarefas: tarefas.filter(t =>
          t.titulo?.toLowerCase().includes(lowerQuery) ||
          t.descricao?.toLowerCase().includes(lowerQuery) ||
          t.responsavelNome?.toLowerCase().includes(lowerQuery) ||
          t.clienteNome?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5),

        evaluations: evaluations.filter(e => 
          e.clientName?.toLowerCase().includes(lowerQuery) ||
          e.evaluatorName?.toLowerCase().includes(lowerQuery) ||
          e.resaleName?.toLowerCase().includes(lowerQuery) ||
          e.salespersonName?.toLowerCase().includes(lowerQuery) ||
          e.formTitle?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5),

        clients: clients.filter(c =>
          c.fantasyName?.toLowerCase().includes(lowerQuery) ||
          c.companyName?.toLowerCase().includes(lowerQuery) ||
          c.codeERP?.toLowerCase().includes(lowerQuery) ||
          c.city?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5),

        users: users.filter(u =>
          u.full_name?.toLowerCase().includes(lowerQuery) ||
          u.email?.toLowerCase().includes(lowerQuery) ||
          u.tipo_usuario?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5),

        tiposUsuario: tiposUsuario.filter(t =>
          t.nome?.toLowerCase().includes(lowerQuery) ||
          t.descricao?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5),

        revendas: revendas.filter(r =>
          r.name?.toLowerCase().includes(lowerQuery) ||
          r.code?.toLowerCase().includes(lowerQuery) ||
          r.state?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5),

        materials: materials.filter(m =>
          m.descricao_material?.toLowerCase().includes(lowerQuery) ||
          m.codigo_material?.toLowerCase().includes(lowerQuery) ||
          m.tipo_material?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5),

        forms: forms.filter(f =>
          f.title?.toLowerCase().includes(lowerQuery) ||
          f.description?.toLowerCase().includes(lowerQuery)
        ).slice(0, 5)
      };

      setResults(searchResults);
      saveRecentSearch(searchQuery);
    } catch (error) {
      console.error('Erro na busca:', error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounce da busca
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    if (query.length >= 2) {
      searchTimeoutRef.current = setTimeout(() => {
        performSearch(query);
      }, 300);
    } else {
      setResults({});
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [query, performSearch]);

  // Contar total de resultados
  const totalResults = Object.values(results).reduce((sum, arr) => sum + arr.length, 0);

  // Filtrar resultados por categoria selecionada
  const filteredResults = selectedCategory 
    ? { [selectedCategory]: results[selectedCategory] || [] }
    : results;

  const renderResultItem = (category, item) => {
    const config = SEARCH_CATEGORIES[category];
    const Icon = config.icon;

    let title = '';
    let subtitle = '';
    let link = createPageUrl(config.page);

    switch (category) {
      case 'tarefas':
        title = item.titulo || 'Tarefa';
        subtitle = `${item.responsavelNome || 'Sem responsável'} • ${item.status || 'pendente'}`;
        link = createPageUrl('MinhasTarefas');
        break;
      case 'evaluations':
        title = item.clientName || 'Avaliação';
        subtitle = `${item.evaluatorName || 'Sem avaliador'} • ${item.evaluationDate ? format(new Date(item.evaluationDate), 'dd/MM/yyyy') : ''}`;
        link = createPageUrl('Dashboard') + '?tab=history';
        break;
      case 'clients':
        title = item.fantasyName || item.companyName;
        subtitle = `${item.city || ''} ${item.state ? `- ${item.state}` : ''} • ${item.codeERP || ''}`;
        link = createPageUrl('PontosDeVenda') + `?search=${encodeURIComponent(item.fantasyName || '')}`;
        break;
      case 'users':
        title = item.full_name;
        subtitle = `${item.email} • ${item.tipo_usuario || 'Sem tipo'}`;
        link = createPageUrl('Usuarios') + `?search=${encodeURIComponent(item.email || '')}`;
        break;
      case 'tiposUsuario':
        title = item.nome;
        subtitle = item.descricao || 'Sem descrição';
        link = createPageUrl('TiposDeUsuarioEPermissoes');
        break;
      case 'revendas':
        title = item.name;
        subtitle = `${item.code || ''} • ${item.state || ''}`;
        link = createPageUrl('Revendas') + `?search=${encodeURIComponent(item.name || '')}`;
        break;
      case 'materials':
        title = item.descricao_material;
        subtitle = `${item.codigo_material || ''} • ${item.tipo_material || ''}`;
        link = createPageUrl('Materiais') + `?search=${encodeURIComponent(item.codigo_material || '')}`;
        break;
      case 'forms':
        title = item.title;
        subtitle = `${item.status === 'ativo' ? 'Ativo' : 'Inativo'} • ${item.questions?.length || 0} perguntas`;
        link = createPageUrl('GestorDeFormularios');
        break;
    }

    return (
      <Link
        key={item.id}
        to={link}
        onClick={onClose}
        className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors group"
      >
        <div className={`p-2 rounded-lg ${config.color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-800 truncate">{title}</p>
          <p className="text-sm text-slate-500 truncate">{subtitle}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
      </Link>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden">
        {/* Header com Input de Busca */}
        <div className="flex items-center border-b px-4">
          <Search className="w-5 h-5 text-slate-400" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar avaliações, clientes, usuários, materiais..."
            className="border-0 focus-visible:ring-0 text-lg py-6"
          />
          {isSearching && <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />}
          {query && !isSearching && (
            <button onClick={() => setQuery('')} className="p-1 hover:bg-slate-100 rounded">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          )}
        </div>

        {/* Filtros por Categoria */}
        {totalResults > 0 && (
          <div className="flex items-center gap-2 px-4 py-3 border-b overflow-x-auto">
            <Badge 
              variant={!selectedCategory ? 'default' : 'outline'}
              className="cursor-pointer whitespace-nowrap"
              onClick={() => setSelectedCategory(null)}
            >
              Todos ({totalResults})
            </Badge>
            {Object.entries(results).map(([key, items]) => {
              if (items.length === 0) return null;
              const config = SEARCH_CATEGORIES[key];
              return (
                <Badge
                  key={key}
                  variant={selectedCategory === key ? 'default' : 'outline'}
                  className="cursor-pointer whitespace-nowrap"
                  onClick={() => setSelectedCategory(key)}
                >
                  {config.label} ({items.length})
                </Badge>
              );
            })}
          </div>
        )}

        {/* Resultados */}
        <ScrollArea className="max-h-[60vh]">
          <div className="p-4">
            {/* Estado inicial - buscas recentes */}
            {!query && recentSearches.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">
                  Buscas Recentes
                </p>
                <div className="space-y-1">
                  {recentSearches.map((search, idx) => (
                    <button
                      key={idx}
                      onClick={() => setQuery(search)}
                      className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-slate-50 text-left"
                    >
                      <Search className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-700">{search}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sugestões de busca quando não há query */}
            {!query && recentSearches.length === 0 && (
              <div className="text-center py-8">
                <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Digite para buscar em todo o sistema</p>
                <div className="flex items-center justify-center gap-1 mt-2 text-sm text-slate-400">
                  <Command className="w-3 h-3" />
                  <span>+ K para abrir a busca rapidamente</span>
                </div>
              </div>
            )}

            {/* Nenhum resultado */}
            {query && query.length >= 2 && !isSearching && totalResults === 0 && (
              <div className="text-center py-8">
                <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 font-medium">Nenhum resultado encontrado</p>
                <p className="text-slate-400 text-sm mt-1">Tente buscar com outros termos</p>
              </div>
            )}

            {/* Query muito curta */}
            {query && query.length < 2 && (
              <div className="text-center py-8">
                <p className="text-slate-500">Digite pelo menos 2 caracteres para buscar</p>
              </div>
            )}

            {/* Lista de Resultados */}
            <AnimatePresence mode="wait">
              {Object.entries(filteredResults).map(([category, items]) => {
                if (!items || items.length === 0) return null;
                const config = SEARCH_CATEGORIES[category];
                
                return (
                  <motion.div
                    key={category}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="mb-6"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        {config.label}
                      </p>
                      <Link
                        to={createPageUrl(config.page)}
                        onClick={onClose}
                        className="text-xs text-purple-600 hover:text-purple-700 flex items-center gap-1"
                      >
                        Ver todos <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                    <div className="space-y-1">
                      {items.map(item => renderResultItem(category, item))}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </ScrollArea>

        {/* Footer com atalhos */}
        <div className="flex items-center justify-between px-4 py-3 border-t bg-slate-50 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white border rounded text-[10px]">↵</kbd>
              Selecionar
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white border rounded text-[10px]">ESC</kbd>
              Fechar
            </span>
          </div>
          <span>Busca em {Object.keys(SEARCH_CATEGORIES).length} categorias</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}