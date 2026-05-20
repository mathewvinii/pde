import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Send, Bot, User, Sparkles, BarChart3, Eye, DollarSign, Package, RotateCcw, MessageCircle, ChevronDown, ArrowLeft, ImagePlus } from 'lucide-react';
import { InvokeLLM, UploadFile } from '@/integrations/Core';
import ReactMarkdown from 'react-markdown';
import RecentClientsWidget from '@/components/ai/RecentClientsWidget';

const QUICK_PROMPTS = [
  { icon: Package, label: 'Pilar Presença', prompt: 'Como melhorar minha execução no Pilar Presença? Quais SKUs são obrigatórios e como garantir a presença correta no PDV?' },
  { icon: BarChart3, label: 'Pilar Posicionamento', prompt: 'Explica as regras do Pilar Posicionamento da Fotografia de Sucesso. Como garantir que os produtos estejam bem posicionados?' },
  { icon: Eye, label: 'Pilar Visibilidade', prompt: 'Quais são as regras do Pilar Visibilidade? Como maximizar a visibilidade dos produtos Heineken no PDV?' },
  { icon: DollarSign, label: 'Pilar Preço', prompt: 'Como funciona o Pilar Preço na FDS? Quais são os critérios de precificação correta?' },
];

async function buildAgentContext() {
  try {
    const configs = await base44.entities.AgentConfig.filter({ isActive: true });
    if (!configs || configs.length === 0) return null;
    const cfg = configs[0];

    let ctx = `Você é ${cfg.agentName || 'o Assistente de Trade Marketing'}, um especialista em execução de trade marketing com profundo conhecimento da Fotografia de Sucesso (FDS) da Heineken.

${cfg.systemInstructions || 'Você auxilia vendedores, promotores e gestores a executar perfeitamente os critérios da Fotografia de Sucesso nos pontos de venda.'}

Sempre responda em português, de forma clara, prática e motivadora. Use exemplos concretos quando possível.`;

    if (cfg.knowledgeBase) ctx += `\n\n## BASE DE CONHECIMENTO GERAL\n${cfg.knowledgeBase}`;
    if (cfg.pillarPresenca) ctx += `\n\n## PILAR PRESENÇA\n${cfg.pillarPresenca}`;
    if (cfg.pillarPosicionamento) ctx += `\n\n## PILAR POSICIONAMENTO\n${cfg.pillarPosicionamento}`;
    if (cfg.pillarVisibilidade) ctx += `\n\n## PILAR VISIBILIDADE\n${cfg.pillarVisibilidade}`;
    if (cfg.pillarPreco) ctx += `\n\n## PILAR PREÇO\n${cfg.pillarPreco}`;
    if (cfg.additionalContext) ctx += `\n\n## INFORMAÇÕES ADICIONAIS\n${cfg.additionalContext}`;

    return { context: ctx, fileUrls: cfg.attachedFiles?.map(f => f.url).filter(Boolean) || [] };
  } catch {
    return null;
  }
}

const DEFAULT_CONTEXT = `Você é o Assistente de Trade Marketing PDE, especialista em execução de trade marketing e Fotografia de Sucesso (FDS) da Heineken.

Você conhece profundamente os 4 pilares da FDS:
- **PRESENÇA**: Garantia dos SKUs obrigatórios por canal no PDV
- **POSICIONAMENTO**: Correto posicionamento dos produtos nas gôndolas e geladeiras
- **VISIBILIDADE**: Uso adequado de materiais de PDV, sinalização e destaque
- **PREÇO**: Cumprimento da política de preços sugeridos

Responda sempre em português, de forma prática, clara e motivadora. Dê sugestões acionáveis baseadas nos critérios da FDS.`;

export default function AgenteTradeMarketing() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [agentCtx, setAgentCtx] = useState(null);
  const [loadingCtx, setLoadingCtx] = useState(true);
  const [showQuick, setShowQuick] = useState(true);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientContext, setClientContext] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.body.dataset.hideNavbar = 'true';
    return () => { document.body.dataset.hideNavbar = 'false'; };
  }, []);

  useEffect(() => {
    buildAgentContext().then(ctx => {
      setAgentCtx(ctx);
      setLoadingCtx(false);
      setMessages([{
        role: 'assistant',
        content: `# Sucesso (FDS)\n\n• 🏪 **Presença, Posicionamento, Visibilidade e Preço**\n• 📋 Análise de avaliações e rotas de execução\n• 💡 Sugestões práticas para melhorar sua pontuação no PDV\n\nComo posso te ajudar hoje?`
      }]);
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const loadClientContext = async (client) => {
    try {
      const evaluations = await base44.entities.Evaluation.filter({ clientId: client.id }, '-evaluationDate', 5);
      
      let ctx = `\n\n---\nContexto do PDV:\nNome: ${client.name}\nÚltima Pontuação: ${client.latestScore}%\nÚltima Avaliação: ${client.evaluationDate || 'N/A'}`;
      
      if (evaluations && evaluations.length > 0) {
        const latestEval = evaluations[0];
        ctx += `\n\nÚltimas Avaliações:\n`;
        evaluations.forEach((evaluation, idx) => {
          ctx += `${idx + 1}. Data: ${evaluation.evaluationDate || 'N/A'} | Pontuação: ${evaluation.score || 'N/A'}% | Avaliador: ${evaluation.evaluatorName || 'N/A'}`;
          if (evaluation.observations) ctx += ` | Observações: ${evaluation.observations}`;
          ctx += '\n';
        });

        if (latestEval.criteria_results && latestEval.criteria_results.length > 0) {
          ctx += `\nResultados dos Critérios (última avaliação):\n`;
          const byPillar = {};
          latestEval.criteria_results.forEach(cr => {
            if (!byPillar[cr.pillar]) byPillar[cr.pillar] = [];
            byPillar[cr.pillar].push(`${cr.criteria_title}: ${cr.is_completed ? '✓' : '✗'}`);
          });
          Object.entries(byPillar).forEach(([pillar, items]) => {
            ctx += `${pillar}:\n${items.map(i => `  • ${i}`).join('\n')}\n`;
          });
        }
      }

      setClientContext(ctx);
    } catch (err) {
      console.error('Erro ao carregar contexto do PDV:', err);
      setClientContext('');
    }
  };

  const handleClientSelect = (client) => {
    setSelectedClient(client);
    loadClientContext(client);
    
    const clientMsg = `📍 Carregado contexto do PDV: ${client.name} (Últimas avaliações carregadas)`;
    setMessages(prev => [...prev, { role: 'assistant', content: clientMsg }]);
  };

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    setInput('');
    setShowQuick(false);
    setMessages(prev => [...prev, { role: 'user', content: userText }]);
    setLoading(true);

    try {
      const systemCtx = agentCtx?.context || DEFAULT_CONTEXT;
      const fileUrls = agentCtx?.fileUrls || [];

      const history = messages
        .slice(-8)
        .map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`)
        .join('\n\n');

      const prompt = `${systemCtx}${clientContext}\n\n---\nHistórico recente:\n${history}\n\nUsuário: ${userText}\n\nAssistente:`;

      const params = { prompt };
      if (fileUrls.length > 0) params.file_urls = fileUrls;

      const response = await InvokeLLM(params);
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Desculpe, ocorreu um erro. Tente novamente.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || loading) return;

    setShowQuick(false);
    setLoading(true);

    try {
      const { file_url } = await UploadFile({ file });
      const systemCtx = agentCtx?.context || DEFAULT_CONTEXT;

      const analysisPrompt = `${systemCtx}${clientContext}

---
O usuário enviou uma foto de uma gôndola ou geladeira no PDV. Analise esta imagem em detalhes contra os 4 pilares da Fotografia de Sucesso (FDS) da Heineken:

1. **PRESENÇA**: Verifique se todos os SKUs obrigatórios estão presentes (Heineken Original, Heineken 0.0, outros do portfólio). Identifique SKUs faltantes.

2. **POSICIONAMENTO**: Avalie se os produtos estão bem posicionados (altura dos olhos, frente das prateleiras, correto enfrentamento). Identifique produtos mal posicionados.

3. **VISIBILIDADE**: Verifique a presença de materiais de PDV, sinalização, destaque visual. Identifique gaps de visibilidade.

4. **PREÇO**: Observe a sinalização de preços, se há precificação visível e se está correta (comparar com preço sugerido se visível).

Após a análise, forneça:
- ✓ O que está bom (pontos positivos)
- ✗ O que precisa melhorar (pontos de ação específicos e prioritários)
- 💡 Sugestões práticas e imediatas`;

      setMessages(prev => [...prev, {
        role: 'user',
        content: '📸 Enviou uma foto para análise'
      }]);

      const response = await InvokeLLM({
        prompt: analysisPrompt,
        file_urls: [file_url]
      });

      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (err) {
      console.error('Erro ao processar imagem:', err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Desculpe, ocorreu um erro ao processar a imagem. Tente novamente.'
      }]);
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const resetChat = () => {
    setMessages([{
      role: 'assistant',
      content: `Conversa reiniciada! 👋 Como posso te ajudar?`
    }]);
    setShowQuick(true);
  };

  if (loadingCtx) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto bg-slate-50">
      {/* Header - Mobile Compact */}
      <div className="shrink-0 px-3 py-2.5 border-b border-slate-100 bg-white flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/Dashboard')} className="text-slate-600 hover:text-slate-800 p-1.5 h-auto">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-sm shrink-0">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xs font-bold text-slate-900 leading-tight truncate">Assistente Trade</h1>
            <p className="text-[10px] text-slate-500 truncate">FDS Heineken</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={resetChat} className="text-slate-400 hover:text-slate-600 p-1.5 h-auto shrink-0">
          <RotateCcw className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Messages - Telegram Style */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 bg-slate-50">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-gradient-to-br from-violet-500 to-purple-600 text-white rounded-br-sm shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 rounded-bl-sm shadow-sm'
            }`}>
              {msg.role === 'assistant' ? (
                <ReactMarkdown
                  className="prose prose-sm prose-slate max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_h1]:text-sm [&_h1]:font-bold [&_h1]:mb-1 [&_p]:my-0.5 [&_ul]:my-1 [&_ul]:ml-3 [&_li]:my-0"
                  components={{
                    p: ({ children }) => <p className="my-0.5">{children}</p>,
                    h1: ({ children }) => <h1 className="text-sm font-bold mb-1">{children}</h1>,
                    h2: ({ children }) => <h2 className="text-sm font-bold mb-1 mt-1">{children}</h2>,
                    h3: ({ children }) => <h3 className="text-sm font-semibold mb-0.5 mt-1">{children}</h3>,
                    ul: ({ children }) => <ul className="my-1 ml-3 list-disc space-y-0.5">{children}</ul>,
                    li: ({ children }) => <li className="text-sm">{children}</li>,
                    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              ) : <p className="text-sm">{msg.content}</p>}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-sm">
              <div className="flex gap-1.5 items-center h-4">
                {[0, 150, 300].map(d => (
                  <span key={d} className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Recent Clients */}
      <RecentClientsWidget 
        onClientSelect={handleClientSelect}
        selectedClientId={selectedClient?.id}
      />

      {/* Quick prompts - Horizontal Scrollable */}
      {showQuick && messages.length <= 1 && (
        <div className="border-t border-slate-100 bg-white shrink-0 px-2 py-1.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {QUICK_PROMPTS.map(({ icon: Icon, label, prompt }) => (
              <button
                key={label}
                onClick={() => sendMessage(prompt)}
                disabled={loading}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-violet-50 hover:border-violet-300 text-slate-700 text-[11px] font-medium transition-colors disabled:opacity-50 active:scale-95 shrink-0 whitespace-nowrap"
              >
                <Icon className="w-3.5 h-3.5 text-violet-600" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input - Telegram Style */}
      <div className="px-3 py-2.5 border-t border-slate-100 bg-white shrink-0">
        <div className="flex gap-2 items-end">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            size="sm"
            variant="outline"
            className="h-10 w-10 p-0 rounded-2xl shrink-0"
            title="Enviar foto"
          >
            <ImagePlus className="w-4 h-4 text-slate-600" />
          </Button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pergunte..."
            rows={1}
            className="flex-1 resize-none rounded-2xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 max-h-20 bg-slate-50 placeholder:text-slate-400"
            style={{ scrollbarWidth: 'none' }}
          />
          <Button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            size="sm"
            className="bg-gradient-to-br from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white h-10 w-10 p-0 rounded-2xl shrink-0 shadow-md"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>
    </div>
  );
}