import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  Sparkles, 
  Wand2, 
  Tag, 
  FileText, 
  Loader2,
  Check,
  Copy,
  RefreshCw,
  Lightbulb
} from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { useToast } from '@/components/ui/use-toast';

export default function AIContentAssistant({ 
  context = '',
  contextType = 'material', // 'material', 'evaluation', 'form', 'general'
  onApplyContent,
  onApplyTags,
  triggerVariant = 'icon' // 'icon', 'button', 'inline'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState('');
  const [suggestedTags, setSuggestedTags] = useState([]);
  const [activeAction, setActiveAction] = useState(null);
  const { toast } = useToast();

  const generateDescription = async () => {
    setIsGenerating(true);
    setActiveAction('description');
    
    try {
      const prompts = {
        material: `Com base no contexto: "${context}", gere uma descrição profissional e detalhada para um material de merchandising. A descrição deve incluir: características físicas, aplicação recomendada, benefícios para o ponto de venda. Máximo 150 palavras.`,
        evaluation: `Com base nas informações: "${context}", gere uma observação/parecer profissional para uma avaliação de ponto de venda. Inclua pontos de destaque, oportunidades de melhoria e recomendações. Máximo 100 palavras.`,
        form: `Com base no título/tema: "${context}", gere uma descrição clara e objetiva para um formulário de avaliação. Explique o propósito e o que será avaliado. Máximo 80 palavras.`,
        general: `Melhore e expanda o seguinte texto de forma profissional: "${context}". Mantenha o tom adequado para ambiente corporativo. Máximo 150 palavras.`
      };

      const response = await InvokeLLM({
        prompt: prompts[contextType] || prompts.general,
        response_json_schema: {
          type: "object",
          properties: {
            description: { type: "string" }
          },
          required: ["description"]
        }
      });

      setGeneratedContent(response.description);
    } catch (error) {
      console.error('Erro ao gerar descrição:', error);
      toast({ title: 'Erro', description: 'Não foi possível gerar o conteúdo.', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const generateTags = async () => {
    setIsGenerating(true);
    setActiveAction('tags');
    
    try {
      const prompt = `Analise o seguinte conteúdo e sugira 5-8 tags/palavras-chave relevantes para categorização: "${context}". As tags devem ser curtas (1-2 palavras) e relevantes para busca e organização.`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            tags: { 
              type: "array", 
              items: { type: "string" }
            }
          },
          required: ["tags"]
        }
      });

      setSuggestedTags(response.tags || []);
    } catch (error) {
      console.error('Erro ao gerar tags:', error);
      toast({ title: 'Erro', description: 'Não foi possível gerar tags.', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const optimizeContent = async () => {
    setIsGenerating(true);
    setActiveAction('optimize');
    
    try {
      const prompt = `Otimize o seguinte texto para maior clareza, impacto e profissionalismo. Corrija erros, melhore a estrutura e torne mais conciso sem perder informações importantes: "${context}"`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            optimized: { type: "string" },
            improvements: { type: "array", items: { type: "string" } }
          },
          required: ["optimized"]
        }
      });

      setGeneratedContent(response.optimized);
    } catch (error) {
      console.error('Erro ao otimizar:', error);
      toast({ title: 'Erro', description: 'Não foi possível otimizar o conteúdo.', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyContent = () => {
    onApplyContent?.(generatedContent);
    toast({ title: 'Aplicado!', description: 'Conteúdo aplicado com sucesso.' });
    setIsOpen(false);
  };

  const handleApplyTags = (tags) => {
    onApplyTags?.(tags);
    toast({ title: 'Tags aplicadas!', description: `${tags.length} tags adicionadas.` });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedContent);
    toast({ title: 'Copiado!', description: 'Texto copiado para a área de transferência.' });
  };

  const TriggerButton = () => {
    if (triggerVariant === 'icon') {
      return (
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Assistente IA">
          <Sparkles className="w-4 h-4 text-purple-500" />
        </Button>
      );
    }
    if (triggerVariant === 'button') {
      return (
        <Button variant="outline" size="sm" className="gap-2">
          <Sparkles className="w-4 h-4 text-purple-500" />
          Assistente IA
        </Button>
      );
    }
    return (
      <span className="text-purple-600 hover:text-purple-700 cursor-pointer flex items-center gap-1 text-sm">
        <Sparkles className="w-3 h-3" /> Sugerir com IA
      </span>
    );
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <div>{TriggerButton()}</div>
      </PopoverTrigger>
      
      <PopoverContent className="w-96 p-0" align="end">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-3 bg-gradient-to-r from-purple-50 to-indigo-50">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              Assistente de Conteúdo IA
            </CardTitle>
          </CardHeader>
          
          <CardContent className="p-4 space-y-4">
            {/* Ações */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={generateDescription}
                disabled={isGenerating || !context}
                className="flex-col h-16 gap-1"
              >
                {isGenerating && activeAction === 'description' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4 text-blue-600" />
                )}
                <span className="text-xs">Gerar Descrição</span>
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={generateTags}
                disabled={isGenerating || !context}
                className="flex-col h-16 gap-1"
              >
                {isGenerating && activeAction === 'tags' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Tag className="w-4 h-4 text-green-600" />
                )}
                <span className="text-xs">Sugerir Tags</span>
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={optimizeContent}
                disabled={isGenerating || !context}
                className="flex-col h-16 gap-1"
              >
                {isGenerating && activeAction === 'optimize' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4 text-amber-600" />
                )}
                <span className="text-xs">Otimizar</span>
              </Button>
            </div>

            {/* Contexto atual */}
            {context && (
              <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded">
                <span className="font-medium">Contexto:</span> {context.substring(0, 100)}...
              </div>
            )}

            {/* Conteúdo gerado */}
            {generatedContent && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Conteúdo Gerado:</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={handleCopy}>
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => activeAction === 'description' ? generateDescription() : optimizeContent()}>
                      <RefreshCw className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <Textarea 
                  value={generatedContent} 
                  onChange={(e) => setGeneratedContent(e.target.value)}
                  className="text-sm min-h-[100px]"
                />
                {onApplyContent && (
                  <Button size="sm" onClick={handleApplyContent} className="w-full bg-purple-600 hover:bg-purple-700">
                    <Check className="w-4 h-4 mr-2" />
                    Aplicar Conteúdo
                  </Button>
                )}
              </div>
            )}

            {/* Tags sugeridas */}
            {suggestedTags.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-medium text-slate-600">Tags Sugeridas:</span>
                <div className="flex flex-wrap gap-1">
                  {suggestedTags.map((tag, i) => (
                    <Badge 
                      key={i} 
                      variant="outline" 
                      className="cursor-pointer hover:bg-purple-50 transition-colors"
                      onClick={() => handleApplyTags([tag])}
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
                {onApplyTags && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => handleApplyTags(suggestedTags)} 
                    className="w-full"
                  >
                    <Tag className="w-4 h-4 mr-2" />
                    Aplicar Todas as Tags
                  </Button>
                )}
              </div>
            )}

            {!context && (
              <div className="text-center py-4 text-slate-400">
                <Lightbulb className="w-8 h-8 mx-auto mb-2" />
                <p className="text-xs">Digite algum conteúdo para usar o assistente</p>
              </div>
            )}
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
}