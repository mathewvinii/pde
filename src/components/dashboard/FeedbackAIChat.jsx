import React, { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Send, Bot, User, Lightbulb, HelpCircle, TrendingUp, X, MessageCircle } from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import ReactMarkdown from 'react-markdown';

const QUICK_PROMPTS = [
  { icon: HelpCircle, label: 'Por que recebi esta nota?', prompt: 'Por que recebi esta nota? Explica os critérios que podem ter influenciado o resultado.' },
  { icon: TrendingUp, label: 'Sugestões de melhoria', prompt: 'Com base nas minhas respostas neste formulário, quais são as principais sugestões práticas para melhorar minha pontuação?' },
  { icon: Lightbulb, label: 'O que eu fiz bem?', prompt: 'O que eu fiz bem nesta avaliação? Quais são os pontos positivos?' },
];

function buildSystemContext(evaluation) {
  const formTitle = evaluation.formTitle || 'Formulário';
  const score = evaluation.score ?? '—';
  const clientName = evaluation.clientName || '—';
  const date = evaluation.evaluationDate ? new Date(evaluation.evaluationDate).toLocaleDateString('pt-BR') : '—';

  let responseSummary = '';
  if (evaluation.custom_form_responses?.length > 0) {
    responseSummary = evaluation.custom_form_responses.map(r =>
      `- Pergunta: "${r.question_text || r.questionId}"\n  Resposta: ${r.answer || '(sem resposta)'}`
    ).join('\n');
  }

  return `Você é um assistente de coaching de vendas, especializado em dar feedbacks construtivos e práticos aos vendedores.

Contexto da avaliação:
- Formulário: ${formTitle}
- Cliente avaliado: ${clientName}
- Data: ${date}
- Pontuação obtida: ${score} pontos

Respostas do vendedor no formulário:
${responseSummary || '(respostas não disponíveis)'}

Instruções:
- Responda de forma amigável, encorajadora e prática, sempre em português.
- Quando der sugestões, seja específico, referenciando as perguntas e respostas concretas do formulário.
- Mantenha as respostas concisas (máximo 3-4 parágrafos) e use bullet points quando listar sugestões.
- Se o vendedor pedir esclarecimentos sobre uma nota baixa, explique de forma empática quais critérios podem ter afetado o resultado.
- Nunca invente dados que não estão no contexto fornecido.`;
}

export default function FeedbackAIChat({ isOpen, onClose, evaluation }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && evaluation) {
      setMessages([{
        role: 'assistant',
        content: `Olá! 👋 Estou aqui para te ajudar a entender melhor sua avaliação no formulário **${evaluation.formTitle || 'formulário'}**.\n\nVocê obteve **${evaluation.score ?? '—'} pontos**. Pode me perguntar sobre sua nota, pedir sugestões de melhoria ou qualquer dúvida sobre o feedback recebido!`,
      }]);
    }
  }, [isOpen, evaluation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userText }]);
    setLoading(true);

    try {
      const systemContext = buildSystemContext(evaluation);
      const conversationHistory = messages
        .map(m => `${m.role === 'user' ? 'Vendedor' : 'Assistente'}: ${m.content}`)
        .join('\n\n');

      const prompt = `${systemContext}\n\n---\nHistórico da conversa:\n${conversationHistory}\n\nVendedor: ${userText}\n\nAssistente:`;
      const response = await InvokeLLM({ prompt });
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!evaluation) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl h-[85vh] flex flex-col p-0 gap-0 rounded-2xl overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-violet-600 to-purple-700 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-white text-base font-semibold">Assistente de Feedback</DialogTitle>
              <p className="text-violet-200 text-xs mt-0.5 truncate">{evaluation.formTitle} · {evaluation.score ?? '—'} pts · {evaluation.clientName}</p>
            </div>
          </div>
        </DialogHeader>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-slate-50">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-0.5 ${
                msg.role === 'user' ? 'bg-violet-100' : 'bg-white border border-slate-200'
              }`}>
                {msg.role === 'user'
                  ? <User className="w-3.5 h-3.5 text-violet-600" />
                  : <Bot className="w-3.5 h-3.5 text-slate-500" />
                }
              </div>
              <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-violet-600 text-white rounded-tr-sm'
                  : 'bg-white border border-slate-100 text-slate-700 rounded-tl-sm shadow-sm'
              }`}>
                {msg.role === 'assistant' ? (
                  <ReactMarkdown
                    className="prose prose-sm prose-slate max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
                    components={{
                      p: ({ children }) => <p className="my-1">{children}</p>,
                      ul: ({ children }) => <ul className="my-1 ml-4 list-disc space-y-0.5">{children}</ul>,
                      strong: ({ children }) => <strong className="font-semibold text-slate-800">{children}</strong>,
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center">
                <Bot className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                <div className="flex gap-1.5 items-center h-5">
                  <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick prompts */}
        {messages.length <= 1 && (
          <div className="px-4 py-2 flex gap-2 overflow-x-auto border-t border-slate-100 bg-white shrink-0">
            {QUICK_PROMPTS.map(({ icon: Icon, label, prompt }) => (
              <button
                key={label}
                onClick={() => sendMessage(prompt)}
                disabled={loading}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-violet-200 bg-violet-50 text-violet-700 text-xs font-medium hover:bg-violet-100 transition-colors disabled:opacity-50"
              >
                <Icon className="w-3 h-3" /> {label}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="px-4 py-3 border-t border-slate-100 bg-white shrink-0">
          <div className="flex gap-2 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Faça uma pergunta sobre sua avaliação..."
              rows={1}
              className="flex-1 resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 max-h-28 leading-relaxed"
              style={{ scrollbarWidth: 'none' }}
            />
            <Button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              size="sm"
              className="bg-violet-600 hover:bg-violet-700 text-white h-9 w-9 p-0 rounded-xl shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5 text-center">Enter para enviar · Shift+Enter para nova linha</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}