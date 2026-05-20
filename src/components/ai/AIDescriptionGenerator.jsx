import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Sparkles, Loader2, Check, RotateCcw } from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { useToast } from '@/components/ui/use-toast';

export default function AIDescriptionGenerator({ 
  title = '',
  category = '',
  additionalContext = '',
  currentDescription = '',
  onGenerated,
  placeholder = 'A descrição será gerada aqui...',
  maxWords = 150,
  type = 'material' // 'material', 'evaluation', 'observation'
}) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState('');
  const { toast } = useToast();

  const generateDescription = async () => {
    if (!title && !additionalContext) {
      toast({ title: 'Atenção', description: 'Forneça um título ou contexto para gerar a descrição.', variant: 'warning' });
      return;
    }

    setIsGenerating(true);
    
    try {
      let prompt = '';
      
      switch (type) {
        case 'material':
          prompt = `Gere uma descrição profissional para um material de merchandising.
Título/Nome: ${title}
${category ? `Categoria: ${category}` : ''}
${additionalContext ? `Informações adicionais: ${additionalContext}` : ''}

A descrição deve:
- Ser clara e objetiva (máximo ${maxWords} palavras)
- Destacar características e benefícios
- Usar linguagem profissional
- Incluir aplicações recomendadas`;
          break;
          
        case 'evaluation':
          prompt = `Gere uma observação/parecer para uma avaliação de ponto de venda.
Cliente/PDV: ${title}
${additionalContext ? `Contexto da avaliação: ${additionalContext}` : ''}

O parecer deve:
- Ser profissional e construtivo
- Máximo ${maxWords} palavras
- Incluir pontos positivos e oportunidades de melhoria
- Sugerir ações quando aplicável`;
          break;
          
        case 'observation':
          prompt = `Melhore e expanda a seguinte observação de forma profissional:
"${currentDescription || additionalContext}"

O texto melhorado deve:
- Manter a essência da mensagem original
- Ser mais claro e impactante
- Máximo ${maxWords} palavras
- Tom profissional adequado para relatórios`;
          break;
          
        default:
          prompt = `Gere um texto profissional baseado em: ${title || additionalContext}. Máximo ${maxWords} palavras.`;
      }

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            text: { type: "string", description: "Texto gerado" }
          },
          required: ["text"]
        }
      });

      setGeneratedText(response.text);
    } catch (error) {
      console.error('Erro ao gerar:', error);
      toast({ title: 'Erro', description: 'Não foi possível gerar o texto.', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    onGenerated?.(generatedText);
    toast({ title: 'Aplicado!', description: 'Descrição aplicada com sucesso.' });
  };

  const handleRegenerate = () => {
    setGeneratedText('');
    generateDescription();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Descrição com IA</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={generateDescription}
          disabled={isGenerating}
          className="gap-2"
        >
          {isGenerating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4 text-purple-500" />
          )}
          {isGenerating ? 'Gerando...' : 'Gerar com IA'}
        </Button>
      </div>

      {generatedText && (
        <div className="space-y-2 p-3 bg-purple-50 border border-purple-200 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-purple-700">Sugestão da IA:</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRegenerate}
              disabled={isGenerating}
              className="h-6 px-2 text-xs"
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              Regenerar
            </Button>
          </div>
          
          <Textarea
            value={generatedText}
            onChange={(e) => setGeneratedText(e.target.value)}
            className="bg-white min-h-[80px] text-sm"
            placeholder={placeholder}
          />
          
          <Button
            type="button"
            size="sm"
            onClick={handleApply}
            className="w-full bg-purple-600 hover:bg-purple-700"
          >
            <Check className="w-4 h-4 mr-2" />
            Usar Esta Descrição
          </Button>
        </div>
      )}
    </div>
  );
}