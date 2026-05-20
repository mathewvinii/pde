import React, { useState, useEffect } from 'react';
import { Concorrente } from '@/entities/Concorrente';
import { ProdutoConcorrente } from '@/entities/ProdutoConcorrente';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Edit, Trash2, Building2, Package, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const GestaoConcorrentesProdutos = () => {
  const [concorrentes, setConcorrentes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isConcorrenteModalOpen, setIsConcorrenteModalOpen] = useState(false);
  const [isProdutoModalOpen, setIsProdutoModalOpen] = useState(false);
  
  const [currentConcorrente, setCurrentConcorrente] = useState(null);
  const [currentProduto, setCurrentProduto] = useState(null);

  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [concorrentesData, produtosData] = await Promise.all([
        Concorrente.list('-created_date'),
        ProdutoConcorrente.list('-created_date')
      ]);
      setConcorrentes(concorrentesData);
      setProdutos(produtosData);
    } catch (error) {
      toast({ title: "Erro ao carregar dados", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveConcorrente = async (e) => {
    e.preventDefault();
    if (!currentConcorrente || !currentConcorrente.nome) {
      toast({ title: "Erro", description: "O nome do concorrente é obrigatório.", variant: "destructive" });
      return;
    }

    try {
      if (currentConcorrente.id) {
        await Concorrente.update(currentConcorrente.id, currentConcorrente);
        toast({ title: "Sucesso", description: "Concorrente atualizado." });
      } else {
        await Concorrente.create({ ...currentConcorrente, status: currentConcorrente.status || 'ativo' });
        toast({ title: "Sucesso", description: "Concorrente criado." });
      }
      setIsConcorrenteModalOpen(false);
      setCurrentConcorrente(null);
      loadData();
    } catch (error) {
      toast({ title: "Erro ao salvar concorrente", description: error.message, variant: "destructive" });
    }
  };

  const handleDeleteConcorrente = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir este concorrente e todos os seus produtos?")) {
      try {
        // Excluir produtos relacionados primeiro
        const produtosDoConcorrente = produtos.filter(p => p.concorrenteId === id);
        for (const produto of produtosDoConcorrente) {
          await ProdutoConcorrente.delete(produto.id);
        }
        
        await Concorrente.delete(id);
        toast({ title: "Sucesso", description: "Concorrente e seus produtos foram excluídos." });
        loadData();
      } catch (error) {
        toast({ title: "Erro ao excluir concorrente", description: error.message, variant: "destructive" });
      }
    }
  };

  const handleSaveProduto = async (e) => {
    e.preventDefault();
    if (!currentProduto || !currentProduto.nome || !currentProduto.concorrenteId) {
      toast({ title: "Erro", description: "Nome e concorrente são obrigatórios.", variant: "destructive" });
      return;
    }
    
    const concorrenteSelecionado = concorrentes.find(c => c.id === currentProduto.concorrenteId);
    const produtoToSave = { 
        ...currentProduto, 
        concorrenteNome: concorrenteSelecionado.nome,
        status: currentProduto.status || 'ativo'
    };

    try {
      if (currentProduto.id) {
        await ProdutoConcorrente.update(currentProduto.id, produtoToSave);
        toast({ title: "Sucesso", description: "Produto atualizado." });
      } else {
        await ProdutoConcorrente.create(produtoToSave);
        toast({ title: "Sucesso", description: "Produto criado." });
      }
      setIsProdutoModalOpen(false);
      setCurrentProduto(null);
      loadData();
    } catch (error) {
      toast({ title: "Erro ao salvar produto", description: error.message, variant: "destructive" });
    }
  };
  
  const handleDeleteProduto = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir este produto?")) {
      try {
        await ProdutoConcorrente.delete(id);
        toast({ title: "Sucesso", description: "Produto excluído." });
        loadData();
      } catch (error) {
        toast({ title: "Erro ao excluir produto", description: error.message, variant: "destructive" });
      }
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-slate-800">Gestão de Concorrência</CardTitle>
          <CardDescription>Cadastre e gerencie cervejarias concorrentes e seus produtos.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="concorrentes">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="concorrentes"><Building2 className="w-4 h-4 mr-2" />Concorrentes</TabsTrigger>
              <TabsTrigger value="produtos"><Package className="w-4 h-4 mr-2" />Produtos</TabsTrigger>
            </TabsList>
            
            <TabsContent value="concorrentes" className="mt-4">
              <div className="flex justify-end mb-4">
                <Dialog open={isConcorrenteModalOpen} onOpenChange={setIsConcorrenteModalOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={() => setCurrentConcorrente({})}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Concorrente
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{currentConcorrente?.id ? 'Editar' : 'Adicionar'} Concorrente</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSaveConcorrente} className="space-y-4 py-4">
                      <div>
                        <Label htmlFor="nomeConcorrente">Nome</Label>
                        <Input id="nomeConcorrente" value={currentConcorrente?.nome || ''} onChange={(e) => setCurrentConcorrente({...currentConcorrente, nome: e.target.value})} />
                      </div>
                      <div>
                        <Label htmlFor="logoUrl">URL do Logo</Label>
                        <Input id="logoUrl" value={currentConcorrente?.logo_url || ''} onChange={(e) => setCurrentConcorrente({...currentConcorrente, logo_url: e.target.value})} />
                      </div>
                      <div>
                        <Label htmlFor="statusConcorrente">Status</Label>
                        <Select value={currentConcorrente?.status || 'ativo'} onValueChange={(value) => setCurrentConcorrente({...currentConcorrente, status: value})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ativo">Ativo</SelectItem>
                            <SelectItem value="inativo">Inativo</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsConcorrenteModalOpen(false)}>Cancelar</Button>
                        <Button type="submit">Salvar</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <Table>
                <TableHeader><TableRow><TableHead>Logo</TableHead><TableHead>Nome</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Ações</TableHead></TableRow></TableHeader>
                <TableBody>
                  {loading ? <TableRow><TableCell colSpan="4" className="text-center"><Loader2 className="animate-spin inline-block" /></TableCell></TableRow> :
                  concorrentes.map(c => (
                    <TableRow key={c.id}>
                      <TableCell><img src={c.logo_url || `https://via.placeholder.com/40?text=${c.nome.substring(0,1)}`} alt={c.nome} className="w-10 h-10 object-contain rounded-full bg-slate-200" /></TableCell>
                      <TableCell className="font-medium">{c.nome}</TableCell>
                      <TableCell><span className={`px-2 py-1 rounded-full text-xs font-medium ${c.status === 'ativo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{c.status}</span></TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => { setCurrentConcorrente(c); setIsConcorrenteModalOpen(true); }}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteConcorrente(c.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="produtos" className="mt-4">
              <div className="flex justify-end mb-4">
                 <Dialog open={isProdutoModalOpen} onOpenChange={setIsProdutoModalOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={() => setCurrentProduto({})}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Produto
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>{currentProduto?.id ? 'Editar' : 'Adicionar'} Produto</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSaveProduto} className="space-y-4 py-4">
                      <div>
                        <Label htmlFor="concorrenteProduto">Concorrente</Label>
                        <Select value={currentProduto?.concorrenteId || ''} onValueChange={(value) => setCurrentProduto({...currentProduto, concorrenteId: value})}>
                          <SelectTrigger><SelectValue placeholder="Selecione o concorrente" /></SelectTrigger>
                          <SelectContent>{concorrentes.filter(c=> c.status === 'ativo').map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div><Label htmlFor="nomeProduto">Nome do Produto</Label><Input id="nomeProduto" value={currentProduto?.nome || ''} onChange={(e) => setCurrentProduto({...currentProduto, nome: e.target.value})} /></div>
                      <div><Label htmlFor="categoriaProduto">Categoria</Label><Input id="categoriaProduto" value={currentProduto?.categoria || ''} onChange={(e) => setCurrentProduto({...currentProduto, categoria: e.target.value})} /></div>
                      <div><Label htmlFor="volumeProduto">Volume</Label><Input id="volumeProduto" value={currentProduto?.volume || ''} onChange={(e) => setCurrentProduto({...currentProduto, volume: e.target.value})} /></div>
                      <div><Label htmlFor="embalagemProduto">Tipo de Embalagem</Label><Input id="embalagemProduto" value={currentProduto?.tipo_embalagem || ''} onChange={(e) => setCurrentProduto({...currentProduto, tipo_embalagem: e.target.value})} /></div>
                      <div>
                        <Label htmlFor="statusProduto">Status</Label>
                        <Select value={currentProduto?.status || 'ativo'} onValueChange={(value) => setCurrentProduto({...currentProduto, status: value})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ativo">Ativo</SelectItem>
                            <SelectItem value="inativo">Inativo</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setIsProdutoModalOpen(false)}>Cancelar</Button>
                        <Button type="submit">Salvar</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <Table>
                <TableHeader><TableRow><TableHead>Produto</TableHead><TableHead>Concorrente</TableHead><TableHead>Categoria</TableHead><TableHead>Volume</TableHead><TableHead>Embalagem</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Ações</TableHead></TableRow></TableHeader>
                <TableBody>
                  {loading ? <TableRow><TableCell colSpan="7" className="text-center"><Loader2 className="animate-spin inline-block" /></TableCell></TableRow> :
                  produtos.map(p => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.nome}</TableCell>
                      <TableCell>{p.concorrenteNome}</TableCell>
                      <TableCell>{p.categoria}</TableCell>
                      <TableCell>{p.volume}</TableCell>
                      <TableCell>{p.tipo_embalagem}</TableCell>
                      <TableCell><span className={`px-2 py-1 rounded-full text-xs font-medium ${p.status === 'ativo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{p.status}</span></TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => { setCurrentProduto(p); setIsProdutoModalOpen(true); }}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteProduto(p.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default GestaoConcorrentesProdutos;