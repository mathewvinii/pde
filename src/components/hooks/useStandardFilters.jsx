import { useState, useEffect } from 'react';
import { parseISO } from 'date-fns';

// Função auxiliar para obter intervalo do mês corrente
function currentMonthRange() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const last = new Date(y, d.getMonth() + 1, 0).getDate();
  return { start: `${y}-${m}-01`, end: `${y}-${m}-${last}` };
}

export const useStandardFilters = (evaluations = [], options = {}) => {
  const { CUR_MONTH_START, CUR_MONTH_END } = options;
  const { start: DEFAULT_START, end: DEFAULT_END } = currentMonthRange();
  
  const [filters, setFilters] = useState({
    startDate: CUR_MONTH_START || DEFAULT_START,
    endDate: CUR_MONTH_END || DEFAULT_END,
    resaleName: '',
    evaluatorName: '',
    salespersonName: '',
    channel: '',
    formTitle: '',
    status: '',
  });

  const [filteredData, setFilteredData] = useState([]);
  const [distinctValues, setDistinctValues] = useState({
    resales: [],
    evaluatorNames: [],
    salespersonNames: [],
    channels: [],
    formTitles: [],
    statuses: ['Aprovada', 'Pendente', 'Reprovada', 'Enviada'],
  });

  // Extrair valores distintos dos dados
  useEffect(() => {
    const resales = [...new Set(evaluations.map(e => e.resaleName).filter(Boolean))].sort();
    const evaluatorNames = [...new Set(evaluations.map(e => e.evaluatorName).filter(Boolean))].sort();
    const salespersonNames = [...new Set(evaluations.map(e => e.salespersonName).filter(Boolean))].sort();
    const channels = [...new Set(evaluations.map(e => e.channel).filter(Boolean))].sort();
    const formTitles = [...new Set(evaluations.map(e => e.formTitle).filter(Boolean))].sort();

    setDistinctValues({
      resales,
      evaluatorNames,
      salespersonNames,
      channels,
      formTitles,
      statuses: ['Aprovada', 'Pendente', 'Reprovada', 'Enviada'],
    });
  }, [evaluations]);

  // Aplicar filtros
  const applyFilters = () => {
    let result = [...evaluations];

    if (filters.startDate) {
      const startDate = parseISO(filters.startDate);
      result = result.filter(e => {
        const evalDate = parseISO(e.evaluationDate);
        return evalDate >= startDate;
      });
    }

    if (filters.endDate) {
      const endDate = parseISO(filters.endDate);
      result = result.filter(e => {
        const evalDate = parseISO(e.evaluationDate);
        return evalDate <= endDate;
      });
    }

    if (filters.resaleName) {
      result = result.filter(e => e.resaleName === filters.resaleName);
    }

    if (filters.evaluatorName) {
      result = result.filter(e => e.evaluatorName === filters.evaluatorName);
    }

    if (filters.salespersonName) {
      result = result.filter(e => e.salespersonName === filters.salespersonName);
    }

    if (filters.channel) {
      result = result.filter(e => e.channel === filters.channel);
    }

    if (filters.formTitle) {
      result = result.filter(e => e.formTitle === filters.formTitle);
    }

    if (filters.status) {
      result = result.filter(e => e.status === filters.status);
    }

    setFilteredData(result);
  };

  // Resetar filtros
  const resetFilters = () => {
    const { start: DEFAULT_START, end: DEFAULT_END } = currentMonthRange();
    setFilters({
      startDate: DEFAULT_START,
      endDate: DEFAULT_END,
      resaleName: '',
      evaluatorName: '',
      salespersonName: '',
      channel: '',
      formTitle: '',
      status: '',
    });
    setFilteredData(evaluations);
  };

  return {
    filters,
    setFilters,
    filteredData,
    distinctValues,
    applyFilters,
    resetFilters,
  };
};