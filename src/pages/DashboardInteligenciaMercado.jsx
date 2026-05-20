import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { format, parseISO, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { PrecoConcorrente } from '@/entities/PrecoConcorrente';
import { VisibilidadeConcorrente } from '@/entities/VisibilidadeConcorrente';
import { Concorrente } from '@/entities/Concorrente';
import { ProdutoConcorrente } from '@/entities/ProdutoConcorrente';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';

import { TrendingUp, TrendingDown, Eye, DollarSign, Store, Users, Calendar, Download, Filter, RotateCcw } from 'lucide-react';
import AIMarketIntelligence from '@/components/ai/AIMarketIntelligence';
import { ContratoConcorrente } from '@/entities/ContratoConcorrente';

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00C49F', '#FFBB28'];

const DashboardInteligenciaMercado = () => {
  const [loading, setLoading] = useState(true);
  const [precos, setPrecos] = useState([]);
  const [visibilidades, setVisibilidades] = useState([]);
  const [concorrentes, setConcorrentes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  // Estados de filtros
  const [filtros, setFiltros] = useState({
    dataInicial: format(subMonths(new Date(), 3), 'yyyy-MM-dd'),
    dataFinal: format(new Date(), 'yyyy-MM-dd'),
    concorrenteId: 'all',
    estado: 'all',
    produtoId: 'all'
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [user, concorrentesData, produtosData] = await Promise.all([
        User.me(),
        Concorrente.filter({ status: 'ativo' }),
        ProdutoConcorrente.filter({ status: 'ativo' })
      ]);
      
      setCurrentUser(user);
      setConcorrentes(concorrentesData);
      setProdutos(produtosData);

      // Carregar dados de preços, visibilidade e contratos dos últimos 6 meses
      const dataInicial = subMonths(new Date(), 6);
      const [precosData, visibilidadesData, contratosData] = await Promise.all([
        PrecoConcorrente.filter({ 
          dataObservacao: { $gte: dataInicial.toISOString() } 
        }, '-dataObservacao'),
        VisibilidadeConcorrente.filter({ 
          dataObservacao: { $gte: dataInicial.toISOString() } 
        }, '-dataObservacao'),
        ContratoConcorrente.list('-created_date', 100)
      ]);

      setPrecos(precosData);
      setVisibilidades(visibilidadesData);
      setContratos(contratosData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Aplicar filtros aos dados
  const dadosFiltrados = useMemo(() => {
    const filterByDate = (item) => {
      if (!filtros.dataInicial && !filtros.dataFinal) return true;
      const itemDate = parseISO(item.dataObservacao);
      const start = filtros.dataInicial ? parseISO(filtros.dataInicial) : null;
      const end = filtros.dataFinal ? parseISO(filtros.dataFinal) : null;
      
      if (start && itemDate < start) return false;
      if (end && itemDate > end) return false;
      return true;
    };

    const precosFiltrados = precos.filter(item => {
      if (!filterByDate(item)) return false;
      if (filtros.concorrenteId !== 'all') {
        const produto = produtos.find(p => p.id === item.produtoConcorrenteId);
        if (!produto || produto.concorrenteId !== filtros.concorrenteId) return false;
      }
      if (filtros.produtoId !== 'all' && item.produtoConcorrenteId !== filtros.produtoId) return false;
      return true;
    });

    const visibilidadesFiltradas = visibilidades.filter(item => {
      if (!filterByDate(item)) return false;
      if (filtros.concorrenteId !== 'all') {
        // Fix: Changed 'products' to 'produtos'
        const produto = produtos.find(p => p.id === item.produtoConcorrenteId);
        if (!produto || produto.concorrenteId !== filtros.concorrenteId) return false;
      }
      if (filtros.produtoId !== 'all' && item.produtoConcorrenteId !== filtros.produtoId) return false;
      return true;
    });

    return { precos: precosFiltrados, visibilidades: visibilidadesFiltradas };
  }, [precos, visibilidades, produtos, filtros]);

  // KPIs calculados
  const kpis = useMemo(() => {
    const { precos: precosFiltrados, visibilidades: visibilidadesFiltradas } = dadosFiltrados;
    
    const precoMedio = precosFiltrados.length > 0 
      ? precosFiltrados.reduce((sum, p) => sum + p.precoObservado, 0) / precosFiltrados.length 
      : 0;
    
    const pdvsMonitorados = new Set([
      ...precosFiltrados.map(p => p.clienteId),
      ...visibilidadesFiltradas.map(v => v.clienteId)
    ]).size;

    const concorrentesAtivos = new Set([
      ...precosFiltrados.map(p => p.concorrenteNome),
      ...visibilidadesFiltradas.map(v => v.concorrenteNome)
    ]).size;

    return {
      totalObservacoes: precosFiltrados.length + visibilidadesFiltradas.length,
      precoMedio: precoMedio,
      pdvsMonitorados: pdvsMonitorados,
      concorrentesAtivos: concorrentesAtivos,
      totalPrecos: precosFiltrados.length,
      totalVisibilidades: visibilidadesFiltradas.length
    };
  }, [dadosFiltrados]);

  // Dados para gráfico de tendência de preços
  const dadosTendenciaPrecos = useMemo(() => {
    const { precos: precosFiltrados } = dadosFiltrados;
    
    const groupedByMonth = precosFiltrados.reduce((acc, preco) => {
      const month = format(parseISO(preco.dataObservacao), 'yyyy-MM');
      if (!acc[month]) acc[month] = [];
      acc[month].push(preco);
      return acc;
    }, {});

    return Object.entries(groupedByMonth)
      .map(([month, precos]) => ({
        mes: format(parseISO(month + '-01'), 'MMM/yy', { locale: ptBR }),
        precoMedio: (precos.reduce((sum, p) => sum + p.precoObservado, 0) / precos.length).toFixed(2),
        observacoes: precos.length
      }))
      .sort((a, b) => a.mes.localeCompare(b.mes));
  }, [dadosFiltrados]);

  // Dados para gráfico de visibilidade por tipo
  const dadosVisibilidadeTipo = useMemo(() => {
    const { visibilidades: visibilidadesFiltradas } = dadosFiltrados;
    
    const grouped = visibilidadesFiltradas.reduce((acc, vis) => {
      acc[vis.tipo_visibilidade] = (acc[vis.tipo_visibilidade] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped).map(([tipo, count]) => ({ tipo, quantidade: count }));
  }, [dadosFiltrados]);

  // Ranking de concorrentes por preço
  const rankingConcorrentesPreco = useMemo(() => {
    const { precos: precosFiltrados } = dadosFiltrados;
    
    const grouped = precosFiltrados.reduce((acc, preco) => {
      if (!acc[preco.concorrenteNome]) {
        acc[preco.concorrenteNome] = { precos: [], total: 0 };
      }
      acc[preco.concorrenteNome].precos.push(preco.precoObservado);
      acc[preco.concorrenteNome].total += 1;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([nome, data]) => ({
        concorrente: nome,
        precoMedio: (data.precos.reduce((sum, p) => sum + p, 0) / data.precos.length).toFixed(2),
        observacoes: data.total
      }))
      .sort((a, b) => parseFloat(b.precoMedio) - parseFloat(a.precoMedio));
  }, [dadosFiltrados]);

  const handleFilterChange = (field, value) => {
    setFiltros(prev => ({ ...prev, [field]: value }));
  };

  const resetFilters = () => {
    setFiltros({
      dataInicial: format(subMonths(new Date(), 3), 'yyyy-MM-dd'),
      dataFinal: format(new Date(), 'yyyy-MM-dd'),
      concorrenteId: 'all',
      estado: 'all',
      produtoId: 'all'
    });
  };

  const handleExportCSV = () => {
    const { precos: precosFiltrados, visibilidades: visibilidadesFiltradas } = dadosFiltrados;

    let csvContent = "data:text/csv;charset=utf-8,";
    const headers = [
        "Data", "Tipo Observacao", "Observador", "Cliente", "Concorrente", "Produto", "Preco", "Tipo Visibilidade", "Descricao"
    ].join(",");
    csvContent += headers + "\r\n";

    const escapeCSV = (str) => `"${(str || '').replace(/"/g, '""')}"`;

    precosFiltrados.forEach(item => {
        const produtoInfo = produtos.find(p => p.id === item.produtoConcorrenteId);
        const row = [
            format(parseISO(item.dataObservacao), 'yyyy-MM-dd HH:mm:ss'),
            "Preço",
            escapeCSV(item.observadorNome),
            escapeCSV(item.clienteNome),
            escapeCSV(item.concorrenteNome),
            escapeCSV(produtoInfo ? `${produtoInfo.nome} ${produtoInfo.volume}` : 'N/A'),
            item.precoObservado,
            "", // Vazio para visibilidade
            escapeCSV(item.observacoes)
        ].join(",");
        csvContent += row + "\r\n";
    });

    visibilidadesFiltradas.forEach(item => {
        const produtoInfo = produtos.find(p => p.id === item.produtoConcorrenteId);
        const row = [
            format(parseISO(item.dataObservacao), 'yyyy-MM-dd HH:mm:ss'),
            "Visibilidade",
            escapeCSV(item.observadorNome),
            escapeCSV(item.clienteNome),
            escapeCSV(item.concorrenteNome),
            escapeCSV(produtoInfo ? `${produtoInfo.nome} ${produtoInfo.volume}` : 'N/A'),
            "", // Vazio para preço
            escapeCSV(item.tipo_visibilidade),
            escapeCSV(item.descricao)
        ].join(",");
        csvContent += row + "\r\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "relatorio_inteligencia_mercado.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800">Dashboard - Inteligência de Mercado</h1>
        <p className="text-slate-600">Monitoramento de preços e visibilidade da concorrência</p>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <Label>Data Inicial</Label>
              <Input 
                type="date" 
                value={filtros.dataInicial}
                onChange={(e) => handleFilterChange('dataInicial', e.target.value)}
              />
            </div>
            <div>
              <Label>Data Final</Label>
              <Input 
                type="date" 
                value={filtros.dataFinal}
                onChange={(e) => handleFilterChange('dataFinal', e.target.value)}
              />
            </div>
            <div>
              <Label>Concorrente</Label>
              <Select value={filtros.concorrenteId} onValueChange={(value) => handleFilterChange('concorrenteId', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Concorrentes</SelectItem>
                  {concorrentes.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Produto</Label>
              <Select value={filtros.produtoId} onValueChange={(value) => handleFilterChange('produtoId', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Produtos</SelectItem>
                  {produtos
                    .filter(p => filtros.concorrenteId === 'all' || p.concorrenteId === filtros.concorrenteId)
                    .map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.nome} - {p.volume}</SelectItem>
                    ))
                  }
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button variant="outline" onClick={resetFilters} className="w-full">
                <RotateCcw className="w-4 h-4 mr-2" />
                Limpar
              </Button>
              <Button onClick={handleExportCSV} className="w-full bg-green-600 hover:bg-green-700">
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Widget de Inteligência IA */}
      <div className="mb-6">
        <AIMarketIntelligence
          concorrentes={concorrentes}
          produtos={produtos}
          precos={dadosFiltrados.precos}
          visibilidade={dadosFiltrados.visibilidades}
          contratos={contratos}
        />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Observações</p>
                <p className="text-2xl font-bold text-slate-800">{kpis.totalObservacoes}</p>
              </div>
              <Eye className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Preço Médio</p>
                <p className="text-2xl font-bold text-slate-800">R$ {kpis.precoMedio.toFixed(2)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">PDVs Monitorados</p>
                <p className="text-2xl font-bold text-slate-800">{kpis.pdvsMonitorados}</p>
              </div>
              <Store className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Concorrentes Ativos</p>
                <p className="text-2xl font-bold text-slate-800">{kpis.concorrentesAtivos}</p>
              </div>
              <Users className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs com análises */}
      <Tabs defaultValue="precos" className="space-y-6">
        <TabsList>
          <TabsTrigger value="precos">Análise de Preços</TabsTrigger>
          <TabsTrigger value="visibilidade">Análise de Visibilidade</TabsTrigger>
          <TabsTrigger value="comparativo">Comparativo</TabsTrigger>
        </TabsList>

        <TabsContent value="precos" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico de Tendência de Preços */}
            <Card>
              <CardHeader>
                <CardTitle>Tendência de Preços Médios</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dadosTendenciaPrecos}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`R$ ${value}`, "Preço Médio"]} />
                    <Legend />
                    <Line type="monotone" dataKey="precoMedio" stroke="#8884d8" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Ranking de Concorrentes */}
            <Card>
              <CardHeader>
                <CardTitle>Ranking por Preço Médio</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={rankingConcorrentesPreco} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="concorrente" type="category" width={80} />
                    <Tooltip formatter={(value) => [`R$ ${value}`, "Preço Médio"]} />
                    <Bar dataKey="precoMedio" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="visibilidade" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gráfico de Visibilidade por Tipo */}
            <Card>
              <CardHeader>
                <CardTitle>Visibilidade por Tipo</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={dadosVisibilidadeTipo}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ tipo, percent }) => `${tipo} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="quantidade"
                    >
                      {dadosVisibilidadeTipo.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Tabela de Dados de Visibilidade */}
            <Card>
              <CardHeader>
                <CardTitle>Últimas Observações de Visibilidade</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Concorrente</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>PDV</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dadosFiltrados.visibilidades.slice(0, 10).map((vis) => (
                      <TableRow key={vis.id}>
                        <TableCell>{format(parseISO(vis.dataObservacao), 'dd/MM/yy', { locale: ptBR })}</TableCell>
                        <TableCell>{vis.concorrenteNome}</TableCell>
                        <TableCell>{vis.tipo_visibilidade}</TableCell>
                        <TableCell>{vis.clienteNome}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="comparativo" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Comparativo Detalhado</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Concorrente</TableHead>
                    <TableHead className="text-right">Preço Médio</TableHead>
                    <TableHead className="text-right">Obs. Preços</TableHead>
                    <TableHead className="text-right">Obs. Visibilidade</TableHead>
                    <TableHead className="text-right">Total PDVs</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rankingConcorrentesPreco.map((item) => {
                    const visibilidadesConcorrente = dadosFiltrados.visibilidades.filter(v => v.concorrenteNome === item.concorrente);
                    const pdvsUnicos = new Set([
                      ...dadosFiltrados.precos.filter(p => p.concorrenteNome === item.concorrente).map(p => p.clienteId),
                      ...visibilidadesConcorrente.map(v => v.clienteId)
                    ]).size;

                    return (
                      <TableRow key={item.concorrente}>
                        <TableCell className="font-medium">{item.concorrente}</TableCell>
                        <TableCell className="text-right">R$ {item.precoMedio}</TableCell>
                        <TableCell className="text-right">{item.observacoes}</TableCell>
                        <TableCell className="text-right">{visibilidadesConcorrente.length}</TableCell>
                        <TableCell className="text-right">{pdvsUnicos}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DashboardInteligenciaMercado;