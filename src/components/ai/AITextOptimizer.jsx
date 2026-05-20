import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Wand2, 
  Loader2, 
  Check, 
  ArrowRight,
  Lightbulb,
  AlertCircle
} from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { useToast } from '@/components/ui/use-toast';

export default function AITextOptimizer({ 
  originalText = '',
  onOptimized,
  context = '', // Contexto adicional sobre o tipo de texto
  compact = false
}) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedText, setOptimizedText] = useState('');
  const [improvements, setImprovements] = useState([]);
  const { toast } = useToast();

  const optimizeText = async () => {
    if (!originalText || originalText.length < 10) {
      toast({ title: 'Atenção', description: 'Texto muito curto para otimizar.', variant: 'warning' });
      return;
    }

    setIsOptimizing(true);
    setOptimizedText('');
    setImprovements([]);
    
    try {
      const prompt = `Otimize o seguinte texto para maior clareza, impacto e profissionalismo:

Texto original: "${originalText}"
${context ? `Contexto: ${context}` : ''}

Sua tarefa:
1. Corrija erros de gramática e ortografia
2. Melhore a estrutura e fluidez
3. Torne mais conciso sem perder informações importantes
4. Mantenha tom profissional adequado para ambiente corporativo
5. Liste as principais melhorias feitas

Mantenha aproximadamente o mesmo tamanho do texto original.`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            optimized: { type: "string", description: "Texto otimizado" },
            improvements: { 
              type: "array", 
              items: { type: "string" },
              description: "Lista de melhorias aplicadas"
            }
          },
          required: ["optimized"]
        }
      });

      setOptimizedText(response.optimized);
      setImprovements(response.improvements || []);
    } catch (error) {
      console.error('Erro ao otimizar:', error);
      toast({ title: 'Erro', description: 'Não foi possível otimizar o texto.', variant: 'destructive' });
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleApply = () => {
    onOptimized?.(optimizedText);
    toast({ title: 'Aplicado!', description: 'Texto otimizado aplicado com sucesso.' });
    setOptimizedText('');
    setImprovements([]);
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={optimizeText}
          disabled={isOptimizing || !originalText}
          className="h-8 px-2 text-xs gap-1"
        >
          {isOptimizing ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Wand2 className="w-3 h-3 text-amber-500" />
          )}
          Otimizar
        </Button>
        
        {optimizedText && (
          <Button
            type="button"
            size="sm"
            onClick={handleApply}
            className="h-8 px-2 text-xs gap-1 bg-amber-500 hover:bg-amber-600"
          >
            <Check className="w-3 h-3" />
            Aplicar
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-medium">Otimizar Texto</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={optimizeText}
          disabled={isOptimizing || !originalText}
          className="gap-2"
        >
          {isOptimizing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Wand2 className="w-4 h-4 text-amber-500" />
          )}
          {isOptimizing ? 'Otimizando...' : 'Otimizar com IA'}
        </Button>
      </div>

      {optimizedText && (
        <Card className="p-4 bg-amber-50 border-amber-200 space-y-3">
          <div className="flex items-center gap-2 text-amber-700">
            <Lightbulb className="w-4 h-4" />
            <span className="text-sm font-medium">Versão Otimizada</span>
          </div>

          {/* Comparação */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-xs text-slate-500">Original:</span>
              <div className="p-2 bg-white rounded text-sm text-slate-600 border">
                {originalText}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-amber-600 font-medium">Otimizado:</span>
              <Textarea
                value={optimizedText}
                onChange={(e) => setOptimizedText(e.target.value)}
                className="bg-white min-h-[80px] text-sm border-amber-300"
              />
            </div>
          </div>

          {/* Melhorias aplicadas */}
          {improvements.length > 0 && (
            <div className="space-y-1">
              <span className="text-xs text-amber-700 font-medium">Melhorias aplicadas:</span>
              <div className="flex flex-wrap gap-1">
                {improvements.map((imp, i) => (
                  <Badge key={i} variant="outline" className="text-xs bg-white border-amber-300 text-amber-700">
                    {imp}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <Button
            type="button"
            size="sm"
            onClick={handleApply}
            className="w-full bg-amber-500 hover:bg-amber-600"
          >
            <Check className="w-4 h-4 mr-2" />
            Usar Versão Otimizada
          </Button>
        </Card>
      )}
    </div>
  );
}