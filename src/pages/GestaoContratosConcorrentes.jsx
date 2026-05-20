
import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Edit, Trash2, Loader2, FileSignature, Search, Building, User, Download } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format, parseISO, differenceInDays, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { ContratoConcorrente } from '@/entities/ContratoConcorrente';
import { Concorrente } from '@/entities/Concorrente';
import { Client } from '@/entities/Client';
import { User as AuthUser } from '@/entities/User';
import ClientSearch from '@/components/evaluation/ClientSearch'; // Reutilizando

const GestaoContratosConcorrentes = () => {
    const [contratos, setContratos] = useState([]);
    const [filteredContratos, setFilteredContratos] = useState([]);
    const [concorrentes, setConcorrentes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentContrato, setCurrentContrato] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [isClientSearchOpen, setIsClientSearchOpen] = useState(false);

    const { toast } = useToast();

    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            try {
                const [contratosData, concorrentesData, userData] = await Promise.all([
                    ContratoConcorrente.list('-dataFim'),
                    Concorrente.filter({ status: 'ativo' }),
                    AuthUser.me()
                ]);
                setContratos(contratosData);
                setFilteredContratos(contratosData);
                setConcorrentes(concorrentesData);
                setCurrentUser(userData);
            } catch (error) {
                toast({ title: "Erro ao carregar dados", description: error.message, variant: "destructive" });
            } finally {
                setLoading(false);
            }
        };
        loadInitialData();
    }, []);

    useEffect(() => {
        const results = contratos.filter(c =>
            c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.concorrenteNome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.tipo_contrato?.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredContratos(results);
    }, [searchTerm, contratos]);

    const openModal = (contrato = null) => {
        if (contrato) {
            setCurrentContrato({
                ...contrato,
                dataInicio: contrato.dataInicio ? format(parseISO(contrato.dataInicio), 'yyyy-MM-dd') : '',
                dataFim: contrato.dataFim ? format(parseISO(contrato.dataFim), 'yyyy-MM-dd') : ''
            });
        } else {
            setCurrentContrato({
                concorrenteId: '',
                clienteId: '',
                clienteNome: '',
                tipo_contrato: '',
                dataInicio: '',
                dataFim: '',
                valor_estimado: '',
                detalhes: ''
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!currentContrato.concorrenteId || !currentContrato.clienteId || !currentContrato.dataFim || !currentContrato.tipo_contrato) {
            toast({ title: "Campos obrigatórios", description: "Preencha todos os campos obrigatórios.", variant: "destructive" });
            return;
        }
        setIsSubmitting(true);
        try {
            const concorrenteSelecionado = concorrentes.find(c => c.id === currentContrato.concorrenteId);
            const payload = {
                ...currentContrato,
                concorrenteNome: concorrenteSelecionado?.nome,
                dataRegistro: new Date().toISOString(),
                observadorId: currentUser.id,
                observadorNome: currentUser.full_name,
                valor_estimado: parseFloat(currentContrato.valor_estimado) || 0,
            };

            if (payload.id) {
                await ContratoConcorrente.update(payload.id, payload);
                toast({ title: "Sucesso", description: "Contrato atualizado com sucesso." });
            } else {
                await ContratoConcorrente.create(payload);
                toast({ title: "Sucesso", description: "Contrato registrado com sucesso." });
            }
            setIsModalOpen(false);
            const updatedData = await ContratoConcorrente.list('-dataFim');
            setContratos(updatedData);
        } catch (error) {
            toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleDelete = async (id) => {
        if (window.confirm("Tem certeza que deseja excluir este registro de contrato?")) {
            try {
                await ContratoConcorrente.delete(id);
                toast({ title: "Sucesso", description: "Contrato excluído com sucesso." });
                const updatedData = contratos.filter(c => c.id !== id);
                setContratos(updatedData);
            } catch (error) {
                toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
            }
        }
    };

    const handleClientSelectionForModal = (client) => {
        setCurrentContrato(prev => ({
            ...prev,
            clienteId: client.id,
            clienteNome: client.fantasyName,
        }));
        setIsClientSearchOpen(false); // Close the client search modal after selection
    };
    
    const getStatus = (dataFim) => {
        if (!isValid(parseISO(dataFim))) return { text: "Inválido", color: "bg-gray-200 text-gray-800" };
        const hoje = new Date();
        const fim = parseISO(dataFim);
        const diasRestantes = differenceInDays(fim, hoje);

        if (diasRestantes < 0) return { text: "Vencido", color: "bg-red-200 text-red-800" };
        if (diasRestantes <= 30) return { text: "Vence em Breve", color: "bg-yellow-200 text-yellow-800" };
        return { text: "Ativo", color: "bg-green-200 text-green-800" };
    };

    const handleExportCSV = () => {
        let csvContent = "data:text/csv;charset=utf-8,";
        const headers = [
            "Cliente", "Concorrente", "Tipo Contrato", "Data Inicio", "Data Fim", "Status", "Valor Estimado", "Detalhes", "Registrado Por", "Data Registro"
        ].join(",");
        csvContent += headers + "\r\n";

        const escapeCSV = (str) => `"${(str || '').replace(/"/g, '""')}"`;

        filteredContratos.forEach(item => {
            const status = getStatus(item.dataFim).text;
            const row = [
                escapeCSV(item.clienteNome),
                escapeCSV(item.concorrenteNome),
                escapeCSV(item.tipo_contrato),
                item.dataInicio ? format(parseISO(item.dataInicio), 'yyyy-MM-dd') : "",
                item.dataFim ? format(parseISO(item.dataFim), 'yyyy-MM-dd') : "",
                escapeCSV(status),
                item.valor_estimado || 0,
                escapeCSV(item.detalhes),
                escapeCSV(item.observadorNome),
                format(parseISO(item.dataRegistro), 'yyyy-MM-dd HH:mm:ss')
            ].join(",");
            csvContent += row + "\r\n";
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "relatorio_contratos_concorrentes.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="p-4 md:p-6 bg-slate-50 min-h-screen">
            <Card>
                <CardHeader className="flex flex-col md:flex-row justify-between items-start md:items-center">
                    <div>
                        <CardTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                            <FileSignature className="w-6 h-6 text-purple-600" />
                            Gestão de Contratos de Concorrentes
                        </CardTitle>
                    </div>
                    <div className="flex gap-2 mt-4 md:mt-0">
                        <Button onClick={handleExportCSV} variant="outline" className="bg-green-600 hover:bg-green-700 text-white">
                            <Download className="mr-2 h-4 w-4" /> Exportar CSV
                        </Button>
                        <Button onClick={() => openModal()}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Registro
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="mb-4">
                        <Input
                            placeholder="Buscar por cliente, concorrente ou tipo..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="max-w-sm"
                        />
                    </div>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Cliente</TableHead>
                                    <TableHead>Concorrente</TableHead>
                                    <TableHead>Tipo</TableHead>
                                    <TableHead>Fim do Contrato</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Ações</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow><TableCell colSpan={6} className="text-center py-10"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                                ) : filteredContratos.length > 0 ? (
                                    filteredContratos.map(contrato => {
                                        const status = getStatus(contrato.dataFim);
                                        return (
                                            <TableRow key={contrato.id}>
                                                <TableCell className="font-medium">{contrato.clienteNome}</TableCell>
                                                <TableCell>{contrato.concorrenteNome}</TableCell>
                                                <TableCell>{contrato.tipo_contrato}</TableCell>
                                                <TableCell>{isValid(parseISO(contrato.dataFim)) ? format(parseISO(contrato.dataFim), 'dd/MM/yyyy', { locale: ptBR }) : 'Inválida'}</TableCell>
                                                <TableCell><span className={`px-2 py-1 rounded-full text-xs font-semibold ${status.color}`}>{status.text}</span></TableCell>
                                                <TableCell className="flex gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => openModal(contrato)}><Edit className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => handleDelete(contrato.id)}><Trash2 className="h-4 w-4" /></Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                ) : (
                                    <TableRow><TableCell colSpan={6} className="text-center py-10">Nenhum contrato encontrado.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>{currentContrato?.id ? 'Editar' : 'Adicionar'} Registro de Contrato</DialogTitle>
                        <DialogDescription>Preencha os detalhes do acordo comercial do concorrente.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSave} className="grid gap-4 py-4">
                        <div>
                            <Label htmlFor="clienteNome">Cliente *</Label>
                            <div className="flex gap-2">
                                <Input
                                    id="clienteNome"
                                    readOnly
                                    value={currentContrato?.clienteNome || ''}
                                    placeholder="Selecione um cliente"
                                    required // Mark as required, but selection will handle validation
                                />
                                <Button type="button" onClick={() => setIsClientSearchOpen(true)} className="flex-shrink-0">
                                    <Search className="mr-2 h-4 w-4" /> Buscar
                                </Button>
                            </div>
                            {(!currentContrato?.clienteId && isSubmitting) && (
                                <p className="text-sm text-red-500 mt-1">Selecione um cliente.</p>
                            )}
                        </div>
                        
                        <div>
                            <Label htmlFor="concorrenteId">Concorrente *</Label>
                            <Select required value={currentContrato?.concorrenteId} onValueChange={(value) => setCurrentContrato(prev => ({...prev, concorrenteId: value}))}>
                                <SelectTrigger><SelectValue placeholder="Selecione o concorrente" /></SelectTrigger>
                                <SelectContent>
                                    {concorrentes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <div>
                            <Label htmlFor="tipo_contrato">Tipo de Contrato *</Label>
                            <Select required value={currentContrato?.tipo_contrato} onValueChange={(value) => setCurrentContrato(prev => ({...prev, tipo_contrato: value}))}>
                                <SelectTrigger><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Exclusividade de Freezer">Exclusividade de Freezer</SelectItem>
                                    <SelectItem value="Exclusividade de Gôndola">Exclusividade de Gôndola</SelectItem>
                                    <SelectItem value="Ponto Extra Fixo">Ponto Extra Fixo</SelectItem>
                                    <SelectItem value="Subsídio de Material">Subsídio de Material</SelectItem>
                                    <SelectItem value="Verba de Marketing">Verba de Marketing</SelectItem>
                                    <SelectItem value="Outro">Outro</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="dataInicio">Data de Início</Label>
                                <Input id="dataInicio" type="date" value={currentContrato?.dataInicio} onChange={(e) => setCurrentContrato(prev => ({ ...prev, dataInicio: e.target.value }))} />
                            </div>
                            <div>
                                <Label htmlFor="dataFim">Data de Fim *</Label>
                                <Input required id="dataFim" type="date" value={currentContrato?.dataFim} onChange={(e) => setCurrentContrato(prev => ({ ...prev, dataFim: e.target.value }))} />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="valor_estimado">Valor Mensal Estimado (R$)</Label>
                            <Input id="valor_estimado" type="number" placeholder="Ex: 500.00" value={currentContrato?.valor_estimado} onChange={(e) => setCurrentContrato(prev => ({ ...prev, valor_estimado: e.target.value }))} />
                        </div>
                        
                        <div>
                            <Label htmlFor="detalhes">Detalhes</Label>
                            <Textarea id="detalhes" placeholder="Descreva os detalhes do contrato, como volumes, condições, etc." value={currentContrato?.detalhes} onChange={(e) => setCurrentContrato(prev => ({ ...prev, detalhes: e.target.value }))} />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Salvar
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Client Search Modal */}
            <Dialog open={isClientSearchOpen} onOpenChange={setIsClientSearchOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Selecionar Ponto de Venda</DialogTitle>
                        <DialogDescription>Busque e selecione o cliente para vincular ao contrato.</DialogDescription>
                    </DialogHeader>
                    <div className="p-1">
                        <ClientSearch onSelectClient={handleClientSelectionForModal} />
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default GestaoContratosConcorrentes;
