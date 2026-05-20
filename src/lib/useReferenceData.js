/**
 * Hooks de dados de referência usando React Query.
 * 
 * Substitui os padrões manuais com useState/useEffect em cada página.
 * O React Query compartilha o cache entre componentes que usam a mesma queryKey,
 * então múltiplas páginas usando useClients() não fazem fetch múltiplas vezes.
 */
import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const { Client, Revenda, CustomForm, FotografiaSucesso, Criteria, Canal, Evaluation, User, RotaAssessment } = base44.entities;

// TTL padrão para dados de referência (mudam pouco)
const REF_STALE = 10 * 60 * 1000;   // 10 min
const EVAL_STALE = 3 * 60 * 1000;   // 3 min (muda com mais frequência)

export function useClients(filters = { status: 'ativo' }) {
  return useQuery({
    queryKey: ['clients', filters],
    queryFn: () => Client.filter(filters, '-updated_date', 1000),
    staleTime: REF_STALE,
  });
}

export function useRevendas(filters = { status: 'ativa' }) {
  return useQuery({
    queryKey: ['revendas', filters],
    queryFn: () => Revenda.filter(filters),
    staleTime: REF_STALE,
  });
}

export function useCustomForms(filters = { status: 'ativo' }) {
  return useQuery({
    queryKey: ['customForms', filters],
    queryFn: () => CustomForm.filter(filters),
    staleTime: REF_STALE,
  });
}

export function useFotografiasSucesso(filters = { status: 'ativo' }) {
  return useQuery({
    queryKey: ['fotografiasSucesso', filters],
    queryFn: () => FotografiaSucesso.filter(filters),
    staleTime: REF_STALE,
  });
}

export function useCriterios(fotografiaSucessoId = null) {
  return useQuery({
    queryKey: ['criterios', fotografiaSucessoId],
    queryFn: () => fotografiaSucessoId
      ? Criteria.filter({ fotografiaSucessoId })
      : Criteria.list('-created_date', 500),
    staleTime: REF_STALE,
    enabled: fotografiaSucessoId !== undefined,
  });
}

export function useCanais() {
  return useQuery({
    queryKey: ['canais'],
    queryFn: () => Canal.list(),
    staleTime: REF_STALE,
  });
}

export function useEvaluations(limit = 500) {
  return useQuery({
    queryKey: ['evaluations', limit],
    queryFn: () => Evaluation.list('-evaluationDate', limit),
    staleTime: EVAL_STALE,
  });
}

export function useCurrentUser() {
  return useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    staleTime: 15 * 60 * 1000,
  });
}

export function useAllUsers() {
  return useQuery({
    queryKey: ['allUsers'],
    queryFn: () => User.list(),
    staleTime: REF_STALE,
  });
}

export function useRotasAssessment() {
  return useQuery({
    queryKey: ['rotasAssessment'],
    queryFn: () => RotaAssessment.filter({ status: 'ativo' }),
    staleTime: REF_STALE,
  });
}

export function useCustomEvaluations(limit = 500) {
  return useQuery({
    queryKey: ['customEvaluations', limit],
    queryFn: () => Evaluation.filter({ evaluationType: 'Custom' }, '-created_date', limit),
    staleTime: EVAL_STALE,
  });
}

/**
 * Invalida queries após mutação (ex: após criar/editar avaliação).
 * Uso: const { invalidate } = useInvalidator(); invalidate('evaluations');
 */
export function useInvalidator() {
  const qc = useQueryClient();
  return {
    invalidate: (...keys) => Promise.all(keys.map(k => qc.invalidateQueries({ queryKey: [k] }))),
  };
}