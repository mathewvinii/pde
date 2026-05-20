import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trophy, 
  Medal, 
  Star, 
  Target, 
  CheckCircle, 
  TrendingUp, 
  Award,
  Zap,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Lock
} from 'lucide-react';
import { Evaluation } from '@/entities/Evaluation';
import { Tarefa } from '@/entities/Tarefa';
import { motion, AnimatePresence } from 'framer-motion';

// Definição das conquistas
const ACHIEVEMENTS = [
  // Conquistas de Avaliações
  {
    id: 'first_eval',
    name: 'Primeira Avaliação',
    description: 'Realize sua primeira avaliação',
    icon: Star,
    color: 'bg-yellow-500',
    category: 'avaliacoes',
    requirement: { type: 'eval_count', value: 1 }
  },
  {
    id: 'eval_10',
    name: 'Avaliador Iniciante',
    description: 'Complete 10 avaliações',
    icon: Target,
    color: 'bg-blue-500',
    category: 'avaliacoes',
    requirement: { type: 'eval_count', value: 10 }
  },
  {
    id: 'eval_50',
    name: 'Avaliador Experiente',
    description: 'Complete 50 avaliações',
    icon: Medal,
    color: 'bg-purple-500',
    category: 'avaliacoes',
    requirement: { type: 'eval_count', value: 50 }
  },
  {
    id: 'eval_100',
    name: 'Mestre Avaliador',
    description: 'Complete 100 avaliações',
    icon: Trophy,
    color: 'bg-amber-500',
    category: 'avaliacoes',
    requirement: { type: 'eval_count', value: 100 }
  },
  {
    id: 'eval_200',
    name: 'Lenda das Avaliações',
    description: 'Complete 200 avaliações',
    icon: Crown,
    color: 'bg-gradient-to-r from-amber-400 to-orange-500',
    category: 'avaliacoes',
    requirement: { type: 'eval_count', value: 200 }
  },

  // Conquistas de Pontuação
  {
    id: 'score_80',
    name: 'Padrão de Qualidade',
    description: 'Mantenha média de pontuação acima de 80%',
    icon: TrendingUp,
    color: 'bg-green-500',
    category: 'pontuacao',
    requirement: { type: 'avg_score', value: 80 }
  },
  {
    id: 'score_90',
    name: 'Excelência',
    description: 'Mantenha média de pontuação acima de 90%',
    icon: Award,
    color: 'bg-emerald-500',
    category: 'pontuacao',
    requirement: { type: 'avg_score', value: 90 }
  },
  {
    id: 'perfect_eval',
    name: 'Perfeição',
    description: 'Obtenha uma avaliação com 100%',
    icon: Sparkles,
    color: 'bg-pink-500',
    category: 'pontuacao',
    requirement: { type: 'perfect_score', value: 1 }
  },
  {
    id: 'perfect_10',
    name: 'Perfeccionista',
    description: 'Obtenha 10 avaliações com 100%',
    icon: Zap,
    color: 'bg-violet-500',
    category: 'pontuacao',
    requirement: { type: 'perfect_score', value: 10 }
  },

  // Conquistas de Tarefas
  {
    id: 'task_first',
    name: 'Primeira Tarefa',
    description: 'Complete sua primeira tarefa',
    icon: CheckCircle,
    color: 'bg-teal-500',
    category: 'tarefas',
    requirement: { type: 'task_completed', value: 1 }
  },
  {
    id: 'task_10',
    name: 'Executor',
    description: 'Complete 10 tarefas',
    icon: Shield,
    color: 'bg-cyan-500',
    category: 'tarefas',
    requirement: { type: 'task_completed', value: 10 }
  },
  {
    id: 'task_50',
    name: 'Super Executor',
    description: 'Complete 50 tarefas',
    icon: Flame,
    color: 'bg-orange-500',
    category: 'tarefas',
    requirement: { type: 'task_completed', value: 50 }
  },

  // Conquistas de Consistência
  {
    id: 'streak_week',
    name: 'Semana Ativa',
    description: 'Realize avaliações por 7 dias seguidos',
    icon: Flame,
    color: 'bg-red-500',
    category: 'consistencia',
    requirement: { type: 'streak_days', value: 7 }
  },
  {
    id: 'streak_month',
    name: 'Mês de Fogo',
    description: 'Realize avaliações por 30 dias seguidos',
    icon: Crown,
    color: 'bg-amber-600',
    category: 'consistencia',
    requirement: { type: 'streak_days', value: 30 }
  }
];

export default function AchievementsPanel({ userId, userName }) {
  const [evaluations, setEvaluations] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    loadData();
  }, [userId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [evalData, taskData] = await Promise.all([
        Evaluation.filter({ evaluatorName: userName }),
        Tarefa.filter({ responsavelId: userId, status: 'concluida' })
      ]);
      setEvaluations(evalData);
      setTasks(taskData);
    } catch (err) {
      console.error('Erro ao carregar dados para conquistas:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calcular estatísticas
  const stats = useMemo(() => {
    const evalCount = evaluations.length;
    const approvedEvals = evaluations.filter(e => e.status === 'Aprovada');
    const totalScore = approvedEvals.reduce((sum, e) => sum + (e.score || 0), 0);
    const avgScore = approvedEvals.length > 0 ? totalScore / approvedEvals.length : 0;
    const perfectScores = approvedEvals.filter(e => e.score === 100).length;
    const tasksCompleted = tasks.length;

    // Calcular streak de dias
    const evalDates = evaluations
      .map(e => new Date(e.evaluationDate).toDateString())
      .filter((v, i, a) => a.indexOf(v) === i)
      .sort((a, b) => new Date(b) - new Date(a));
    
    let streakDays = 0;
    if (evalDates.length > 0) {
      let currentDate = new Date();
      for (let i = 0; i < evalDates.length; i++) {
        const evalDate = new Date(evalDates[i]);
        const diffDays = Math.floor((currentDate - evalDate) / (1000 * 60 * 60 * 24));
        if (diffDays <= 1) {
          streakDays++;
          currentDate = evalDate;
        } else {
          break;
        }
      }
    }

    return { evalCount, avgScore, perfectScores, tasksCompleted, streakDays };
  }, [evaluations, tasks]);

  // Calcular conquistas desbloqueadas e progresso
  const achievementsWithProgress = useMemo(() => {
    return ACHIEVEMENTS.map(achievement => {
      let current = 0;
      let unlocked = false;

      switch (achievement.requirement.type) {
        case 'eval_count':
          current = stats.evalCount;
          unlocked = current >= achievement.requirement.value;
          break;
        case 'avg_score':
          current = Math.round(stats.avgScore);
          unlocked = stats.evalCount >= 5 && current >= achievement.requirement.value;
          break;
        case 'perfect_score':
          current = stats.perfectScores;
          unlocked = current >= achievement.requirement.value;
          break;
        case 'task_completed':
          current = stats.tasksCompleted;
          unlocked = current >= achievement.requirement.value;
          break;
        case 'streak_days':
          current = stats.streakDays;
          unlocked = current >= achievement.requirement.value;
          break;
      }

      const progress = Math.min((current / achievement.requirement.value) * 100, 100);

      return { ...achievement, current, unlocked, progress };
    });
  }, [stats]);

  const unlockedCount = achievementsWithProgress.filter(a => a.unlocked).length;
  const totalPoints = achievementsWithProgress
    .filter(a => a.unlocked)
    .reduce((sum, a) => sum + (a.requirement.value * 10), 0);

  const filteredAchievements = achievementsWithProgress.filter(a => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unlocked') return a.unlocked;
    return a.category === activeTab;
  });

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-t-xl">
          <div className="h-6 bg-white/30 rounded w-40"></div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="h-20 bg-slate-200 rounded-xl"></div>
            <div className="h-20 bg-slate-200 rounded-xl"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Cabeçalho clicável para expandir/recolher */}
      <button
        onClick={() => setExpanded(prev => !prev)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 text-white"
      >
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4" />
          <span className="font-bold text-sm">Conquistas & Medalhas</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-white/20 text-white border-white/30 text-[10px] px-1.5 py-0.5">
            <Star className="w-2.5 h-2.5 mr-0.5" />
            {totalPoints} pts
          </Badge>
          <Badge className="bg-white/20 text-white border-white/30 text-[10px] px-1.5 py-0.5">
            {unlockedCount}/{ACHIEVEMENTS.length}
          </Badge>
          {expanded ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="achievements-content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4">
              {/* Resumo de Estatísticas */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                <div className="bg-blue-50 rounded-xl p-2 text-center">
                  <Target className="w-4 h-4 text-blue-600 mx-auto mb-0.5" />
                  <p className="text-base font-bold text-blue-700">{stats.evalCount}</p>
                  <p className="text-[9px] text-blue-600">Aval.</p>
                </div>
                <div className="bg-green-50 rounded-xl p-2 text-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mx-auto mb-0.5" />
                  <p className="text-base font-bold text-green-700">{stats.avgScore.toFixed(0)}%</p>
                  <p className="text-[9px] text-green-600">Média</p>
                </div>
                <div className="bg-purple-50 rounded-xl p-2 text-center">
                  <CheckCircle className="w-4 h-4 text-purple-600 mx-auto mb-0.5" />
                  <p className="text-base font-bold text-purple-700">{stats.tasksCompleted}</p>
                  <p className="text-[9px] text-purple-600">Tarefas</p>
                </div>
                <div className="bg-orange-50 rounded-xl p-2 text-center">
                  <Flame className="w-4 h-4 text-orange-600 mx-auto mb-0.5" />
                  <p className="text-base font-bold text-orange-700">{stats.streakDays}</p>
                  <p className="text-[9px] text-orange-600">Streak</p>
                </div>
              </div>

              {/* Tabs de Filtro */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-3">
                <TabsList className="grid w-full grid-cols-5 h-7">
                  <TabsTrigger value="all" className="text-[9px]">Todas</TabsTrigger>
                  <TabsTrigger value="unlocked" className="text-[9px]">
                    <Trophy className="w-2.5 h-2.5 mr-0.5" />{unlockedCount}
                  </TabsTrigger>
                  <TabsTrigger value="avaliacoes" className="text-[9px]">Aval.</TabsTrigger>
                  <TabsTrigger value="pontuacao" className="text-[9px]">Pont.</TabsTrigger>
                  <TabsTrigger value="tarefas" className="text-[9px]">Tarefas</TabsTrigger>
                </TabsList>
              </Tabs>

              {/* Lista de Conquistas */}
              <ScrollArea className="h-[260px]">
                <div className="space-y-2">
                  {filteredAchievements.map((achievement) => {
                    const Icon = achievement.icon;
                    return (
                      <div
                        key={achievement.id}
                        className={`relative rounded-xl p-3 border ${
                          achievement.unlocked
                            ? 'bg-amber-50 border-amber-200'
                            : 'bg-slate-50 border-slate-200 opacity-70'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${achievement.unlocked ? achievement.color : 'bg-slate-300'}`}>
                            {achievement.unlocked
                              ? <Icon className="w-4 h-4 text-white" />
                              : <Lock className="w-4 h-4 text-slate-500" />
                            }
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className={`font-semibold text-xs ${achievement.unlocked ? 'text-slate-800' : 'text-slate-500'}`}>
                                {achievement.name}
                              </h4>
                              {achievement.unlocked && (
                                <Badge className="bg-amber-100 text-amber-700 text-[8px] px-1 py-0">
                                  +{achievement.requirement.value * 10}pts
                                </Badge>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 mb-1">{achievement.description}</p>
                            {!achievement.unlocked && (
                              <div className="flex items-center gap-2">
                                <Progress value={achievement.progress} className="h-1 flex-1 bg-slate-200" />
                                <span className="text-[9px] text-slate-500 whitespace-nowrap">
                                  {achievement.current}/{achievement.requirement.value}
                                </span>
                              </div>
                            )}
                          </div>
                          {achievement.unlocked && <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}