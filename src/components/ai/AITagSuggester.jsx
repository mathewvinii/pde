import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tag, Loader2, Sparkles, Plus, X } from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { useToast } from '@/components/ui/use-toast';

export default function AITagSuggester({ 
  content = '',
  category = '',
  existingTags = [],
  onTagsSelected,
  maxTags = 8
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedTags, setSuggestedTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const { toast } = useToast();

  const generateTags = async () => {
    if (!content) {
      toast({ title: 'Atenção', description: 'Forneça conteúdo para gerar sugestões de tags.', variant: 'warning' });
      return;
    }

    setIsLoading(true);
    
    try {
      const prompt = `Analise o seguinte conteúdo e sugira ${maxTags} tags/palavras-chave relevantes para categorização e busca:

Conteúdo: "${content}"
${category ? `Categoria: ${category}` : ''}
${existingTags.length > 0 ? `Tags existentes (evitar duplicatas): ${existingTags.join(', ')}` : ''}

Regras para as tags:
- Cada tag deve ter 1-3 palavras
- Devem ser relevantes para busca e organização
- Misture tags específicas e genéricas
- Evite tags muito vagas como "bom" ou "importante"
- Use termos do setor de trade marketing/merchandising quando aplicável`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            tags: { 
              type: "array", 
              items: { type: "string" },
              description: "Lista de tags sugeridas"
            }
          },
          required: ["tags"]
        }
      });

      // Filtrar tags que já existem
      const newTags = (response.tags || []).filter(
        tag => !existingTags.some(et => et.toLowerCase() === tag.toLowerCase())
      );
      
      setSuggestedTags(newTags);
      setSelectedTags([]);
    } catch (error) {
      console.error('Erro ao gerar tags:', error);
      toast({ title: 'Erro', description: 'Não foi possível gerar tags.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleApply = () => {
    if (selectedTags.length === 0) {
      toast({ title: 'Atenção', description: 'Selecione ao menos uma tag.', variant: 'warning' });
      return;
    }
    onTagsSelected?.(selectedTags);
    setSuggestedTags([]);
    setSelectedTags([]);
    toast({ title: 'Tags aplicadas!', description: `${selectedTags.length} tag(s) adicionada(s).` });
  };

  const handleApplyAll = () => {
    onTagsSelected?.(suggestedTags);
    setSuggestedTags([]);
    setSelectedTags([]);
    toast({ title: 'Tags aplicadas!', description: `${suggestedTags.length} tag(s) adicionada(s).` });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-slate-500" />
          <span className="text-sm font-medium">Tags</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={generateTags}
          disabled={isLoading || !content}
          className="gap-2"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4 text-purple-500" />
          )}
          Sugerir Tags
        </Button>
      </div>

      {/* Tags existentes */}
      {existingTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {existingTags.map((tag, i) => (
            <Badge key={i} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      {/* Tags sugeridas */}
      {suggestedTags.length > 0 && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg space-y-3">
          <span className="text-xs font-medium text-green-700">Sugestões da IA (clique para selecionar):</span>
          
          <div className="flex flex-wrap gap-1">
            {suggestedTags.map((tag, i) => (
              <Badge 
                key={i} 
                variant={selectedTags.includes(tag) ? "default" : "outline"}
                className={`cursor-pointer transition-all text-xs ${
                  selectedTags.includes(tag) 
                    ? 'bg-green-600 hover:bg-green-700' 
                    : 'hover:bg-green-100 border-green-300'
                }`}
                onClick={() => toggleTag(tag)}
              >
                {selectedTags.includes(tag) ? (
                  <X className="w-3 h-3 mr-1" />
                ) : (
                  <Plus className="w-3 h-3 mr-1" />
                )}
                {tag}
              </Badge>
            ))}
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleApplyAll}
              className="flex-1 text-xs"
            >
              Adicionar Todas
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              disabled={selectedTags.length === 0}
              className="flex-1 bg-green-600 hover:bg-green-700 text-xs"
            >
              Adicionar Selecionadas ({selectedTags.length})
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}