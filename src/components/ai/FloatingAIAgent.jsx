import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Bot, X, Send, Loader2, Minimize2, Maximize2, RotateCcw, Package, BarChart3, Eye, DollarSign, Mic, MicOff } from 'lucide-react';
import { User } from '@/entities/User';
import { Revenda } from '@/entities/Revenda';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';

const QUICK = [
  { icon: Package, label: 'Presença', prompt: 'Como garantir a Presença correta no PDV segundo a FDS Heineken?' },
  { icon: BarChart3, label: 'Posicionamento', prompt: 'Explique as regras do Pilar Posicionamento da FDS.' },
  { icon: Eye, label: 'Visibilidade', prompt: 'Como maximizar a Visibilidade dos produtos no PDV?' },
  { icon: DollarSign, label: 'Preço', prompt: 'Como funciona o Pilar Preço na FDS?' },
];

const DEFAULT_CTX = `Você é o Assistente de Trade Marketing PDE, especialista em execução de trade marketing e Fotografia de Sucesso (FDS) da Heineken. Conhece os 4 pilares: PRESENÇA, POSICIONAMENTO, VISIBILIDADE e PREÇO. Responda sempre em português, de forma prática e motivadora.`;

async function getAgentContext(userState) {
  try {
    const configs = await base44.entities.AgentConfig.filter({ isActive: true });
    if (!configs?.length) return { context: DEFAULT_CTX, fileUrls: [] };
    const cfg = configs[0];
    let ctx = `Você é ${cfg.agentName || 'o Assistente de Trade Marketing'}, especialista em execução de trade marketing e Fotografia de Sucesso (FDS) da Heineken.\n\n${cfg.systemInstructions || ''}`;
    if (cfg.knowledgeBase) ctx += `\n\n## BASE DE CONHECIMENTO GERAL\n${cfg.knowledgeBase}`;
    // Injetar conhecimento regional do estado do usuário
    if (userState && cfg.stateKnowledge?.length) {
      const stateEntry = cfg.stateKnowledge.find(s => s.state === userState);
      if (stateEntry?.knowledgeBase) {
        ctx += `\n\n## BASE DE CONHECIMENTO REGIONAL (${userState})\n${stateEntry.knowledgeBase}`;
      }
    }
    if (cfg.pillarPresenca) ctx += `\n\n## PILAR PRESENÇA\n${cfg.pillarPresenca}`;
    if (cfg.pillarPosicionamento) ctx += `\n\n## PILAR POSICIONAMENTO\n${cfg.pillarPosicionamento}`;
    if (cfg.pillarVisibilidade) ctx += `\n\n## PILAR VISIBILIDADE\n${cfg.pillarVisibilidade}`;
    if (cfg.pillarPreco) ctx += `\n\n## PILAR PREÇO\n${cfg.pillarPreco}`;
    if (cfg.additionalContext) ctx += `\n\n## CONTEXTO ADICIONAL\n${cfg.additionalContext}`;
    // Filtrar arquivos: globais (sem estado) + arquivos do estado do usuário
    const allFiles = cfg.attachedFiles || [];
    const relevantFiles = allFiles.filter(f => !f.state || f.state === userState);
    return { context: ctx, fileUrls: relevantFiles.map(f => f.url).filter(Boolean) };
  } catch {
    return { context: DEFAULT_CTX, fileUrls: [] };
  }
}

export default function FloatingAIAgent() {
  const location = useLocation();
  const isAgentPage = location.pathname.toLowerCase().includes('agentetrademarketing');
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  // Ocultar quando a página sinaliza data-hideFloatingAgent no body
  useEffect(() => {
    const check = () => setHidden(document.body.dataset.hideFloatingAgent === 'true');
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-hide-floating-agent'] });
    return () => observer.disconnect();
  }, []);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [agentCtx, setAgentCtx] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState('');
  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setIsRecording(false);
    setInterimText('');
  };

  const startVoice = async () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Seu navegador não suporta reconhecimento de voz.'); return; }
    if (isRecording) { stopVoice(); return; }

    // Solicitar permissão explicitamente (essencial no mobile)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop()); // libera stream, só queríamos a permissão
    } catch (err) {
      alert('Permissão para o microfone negada. Habilite nas configurações do seu navegador.');
      return;
    }

    const rec = new SR();
    rec.lang = 'pt-BR';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onstart = () => setIsRecording(true);
    rec.onresult = (e) => {
      let interim = '';
      let final = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else interim += t;
      }
      if (final) setInput(prev => (prev + ' ' + final).trim());
      setInterimText(interim);
    };
    rec.onerror = () => { setIsRecording(false); setInterimText(''); };
    rec.onend = () => { setIsRecording(false); setInterimText(''); };
    recognitionRef.current = rec;
    rec.start();
  };

  // Load agent context on first open
  useEffect(() => {
    if (open && !agentCtx) {
      User.me().then(async user => {
        let userState = user?.state || null;
        // Tentar obter estado pela revenda do usuário
        if (!userState && user?.revendaIds?.length) {
          try {
            const revenda = await Revenda.get(user.revendaIds[0]);
            userState = revenda?.state || null;
          } catch {}
        }
        getAgentContext(userState).then(setAgentCtx);
      }).catch(() => getAgentContext(null).then(setAgentCtx));
    }
    if (open && messages.length === 0) {
      setMessages([{
        role: 'assistant',
        content: '👋 Olá! Sou seu **Assistente de Trade Marketing**.\nComo posso te ajudar com a execução no PDV hoje?'
      }]);
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const t = (text || input).trim();
    if (!t || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: t }]);
    setLoading(true);
    try {
      const ctx = agentCtx?.context || DEFAULT_CTX;
      const fileUrls = agentCtx?.fileUrls || [];
      const history = messages.slice(-6).map(m => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.content}`).join('\n\n');
      const prompt = `${ctx}\n\n---\n${history}\n\nUsuário: ${t}\n\nAssistente:`;
      const params = { prompt };
      if (fileUrls.length) params.file_urls = fileUrls;
      const res = await base44.integrations.Core.InvokeLLM(params);
      setMessages(prev => [...prev, { role: 'assistant', content: res }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Ocorreu um erro. Tente novamente.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const reset = () => {
    setMessages([{ role: 'assistant', content: '👋 Conversa reiniciada! Como posso ajudar?' }]);
  };

  // Desktop: larger panel; Mobile: full-width near bottom, fixed height
  const panelW = expanded ? 'md:w-[520px]' : 'md:w-[400px]';
  const panelH = expanded ? 'md:h-[640px]' : 'md:h-[520px]';

  if (isAgentPage || hidden) return null;

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="fab"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.93 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-12 h-12 rounded-xl text-white flex items-center justify-center"
            style={{ background: '#2563EB', boxShadow: '0 4px 16px rgba(37,99,235,0.4)' }}
            aria-label="Abrir Assistente IA"
          >
            <Bot className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 30, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className={`fixed z-50 flex flex-col bg-white overflow-hidden
              bottom-[76px] left-3 right-3 h-[60vh]
              md:bottom-6 md:left-auto md:right-6 md:h-auto
              ${panelW} ${panelH}`}
            style={{ borderRadius: '12px', border: '1px solid #E5E7EB', boxShadow: '0 8px 40px rgba(0,0,0,0.13), 0 2px 8px rgba(0,0,0,0.06)' }}
          >
            {/* Header */}
            <div className="flex items-center gap-2.5 px-4 py-3 shrink-0" style={{ background: '#1d4ed8', borderBottom: '1px solid #1e40af' }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.15)' }}>
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-[13px] font-semibold leading-tight">Assistente Trade IA</p>
                <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.5)' }}>FDS · Execução · PDV</p>
              </div>
              <button onClick={reset} aria-label="Nova conversa" className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setExpanded(v => !v)} aria-label={expanded ? 'Minimizar' : 'Expandir'} className="hidden md:flex text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer">
                {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button onClick={() => setOpen(false)} aria-label="Fechar assistente" className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3" style={{ background: '#F5F7FA', scrollbarWidth: 'thin' }}>
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center mt-0.5"
                    style={{ background: msg.role === 'user' ? '#111827' : '#2563EB' }}>
                    <Bot className="w-3 h-3 text-white" />
                  </div>
                  <div
                    className="max-w-[82%] px-3 py-2 text-xs leading-relaxed"
                    style={{
                      borderRadius: msg.role === 'user' ? '12px 2px 12px 12px' : '2px 12px 12px 12px',
                      background: msg.role === 'user' ? '#111827' : '#ffffff',
                      color: msg.role === 'user' ? '#ffffff' : '#111827',
                      border: msg.role === 'user' ? 'none' : '1px solid #E5E7EB',
                    }}>
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown
                        className="prose prose-xs max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
                        components={{
                          p: ({ children }) => <p className="my-0.5">{children}</p>,
                          ul: ({ children }) => <ul className="my-0.5 ml-3 list-disc">{children}</ul>,
                          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    ) : <p>{msg.content}</p>}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: '#2563EB' }}>
                    <Bot className="w-3 h-3 text-white" />
                  </div>
                  <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-sm px-3 py-2 shadow-sm">
                    <div className="flex gap-1 items-center h-4">
                      {[0,150,300].map(d => <span key={d} className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: 'hsl(231 48% 54%)', animationDelay: `${d}ms` }} />)}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Quick prompts — only show at start */}
            {messages.length <= 1 && (
              <div className="px-3 py-2 bg-white border-t border-slate-100 shrink-0">
                <div className="grid grid-cols-2 gap-1.5">
                  {QUICK.map(({ icon: Icon, label, prompt }) => (
                    <button key={label} onClick={() => sendMessage(prompt)} disabled={loading}
                      className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors disabled:opacity-50"
                      style={{ borderColor: '#E5E7EB', background: '#F5F7FA', color: '#374151' }}>
                      <Icon className="w-3 h-3 shrink-0" style={{ color: '#2563EB' }} /> {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="px-3 py-2.5 border-t border-slate-100 bg-white shrink-0">
              <div className="flex gap-2 items-end">
                <textarea
                  ref={inputRef}
                  value={isRecording && interimText ? input + ' ' + interimText : input}
                  onChange={e => {
                    if (!isRecording) setInput(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                  }}
                  onKeyDown={handleKey}
                  placeholder={isRecording ? 'Fale agora...' : 'Pergunte sobre FDS, pilares, execução...'}
                  rows={1}
                  className="flex-1 resize-none rounded-lg border px-3 py-2 text-xs focus:outline-none bg-white"
                  style={{ borderColor: '#E5E7EB', outline: 'none', scrollbarWidth: 'none', minHeight: '32px', maxHeight: '120px', overflowY: 'auto' }}
                   onFocus={e => e.target.style.borderColor = '#2563EB'}
                   onBlur={e => e.target.style.borderColor = '#E5E7EB'}
                />
                {isRecording && (
                  <div className="flex items-center gap-1.5 px-2 py-1 bg-red-50 border border-red-200 rounded-xl text-red-600 text-[10px] font-medium shrink-0">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    Gravando...
                  </div>
                )}
                <button
                  onClick={startVoice}
                  disabled={loading}
                  title={isRecording ? 'Parar gravação' : 'Falar com o assistente'}
                  className={`h-8 w-8 p-0 rounded-xl shrink-0 flex items-center justify-center transition-colors disabled:opacity-50 ${
                    isRecording
                      ? 'bg-red-500 hover:bg-red-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
                <Button onClick={() => sendMessage()} disabled={!input.trim() || loading}
                  size="sm" className="text-white h-8 w-8 p-0 rounded-lg shrink-0" style={{ background: '#2563EB' }}>
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}