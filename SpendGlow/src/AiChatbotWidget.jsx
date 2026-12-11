import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  MessageSquare,
  X,
  Send,
  Wifi,
  WifiOff,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

/**
 * Always-Available AI Chatbot Widget
 * Connects to the standalone FastAPI AI Chatbot Microservice (http://127.0.0.1:8001)
 * Automatically falls back to local intelligence if the microservice is offline.
 */
export default function AiChatbotWidget({
  transactions = [],
  monthlyBudget = 40000,
  serviceUrl = 'http://127.0.0.1:8001',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [serviceOnline, setServiceOnline] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState([
    'What is my top spend?',
    'Daily safe limit?',
    'Can I afford ₹1,500?',
  ]);
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      sender: 'bot',
      text: "Hi! I'm your always-on SpendGlow AI Advisor. Ask me about your budget, top expenses, or whether you can afford a purchase!",
    },
  ]);

  const chatEndRef = useRef(null);

  // Poll microservice health every 10s so the user always sees live status
  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        const res = await fetch(`${serviceUrl}/health`, { method: 'GET' });
        if (active) setServiceOnline(res.ok);
      } catch {
        if (active) setServiceOnline(false);
      }
    };
    checkHealth();
    const timer = setInterval(checkHealth, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [serviceUrl]);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Local fallback if microservice isn't started yet
  const localFallbackReply = (query) => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const spent = expenses.reduce((s, t) => s + t.amount, 0);
    const remaining = Math.max(0, monthlyBudget - spent);
    const q = query.toLowerCase();

    if (q.includes('safe') || q.includes('daily') || q.includes('budget')) {
      return `You have ₹${remaining.toLocaleString('en-IN')} remaining out of ₹${monthlyBudget.toLocaleString('en-IN')}.`;
    }
    return `You've spent ₹${spent.toLocaleString('en-IN')} so far this month. Start the FastAPI microservice on port 8001 for full multi-turn memory & affordability checks!`;
  };

  const sendMessage = async (presetText) => {
    const text = (presetText ?? input).trim();
    if (!text || isSending) return;

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    if (!presetText) setInput('');
    setIsSending(true);

    try {
      const response = await fetch(`${serviceUrl}/api/v1/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: 'spendglow-web-client',
          message: text,
          monthly_budget: monthlyBudget,
          transactions,
        }),
      });

      if (!response.ok) throw new Error('Microservice error');
      const data = await response.json();

      setServiceOnline(true);
      setMessages((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, sender: 'bot', text: data.reply },
      ]);
      if (data.suggested_prompts?.length) {
        setSuggestions(data.suggested_prompts);
      }
    } catch {
      setServiceOnline(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: localFallbackReply(text),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-24 right-4 sm:right-6 z-50 flex flex-col items-end font-sans">
      {isOpen && (
        <div className="mb-3 w-[90vw] max-w-sm bg-slate-900/95 backdrop-blur-xl border border-indigo-500/50 rounded-3xl shadow-2xl shadow-indigo-950/70 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 px-4 py-3.5 flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black tracking-wide">
                  SpendGlow AI Chatbot
                </h3>
                <p className="text-[10px] text-indigo-100 flex items-center gap-1">
                  {serviceOnline ? (
                    <>
                      <Wifi className="w-3 h-3 text-emerald-300" />
                      <span>Microservice Connected (Port 8001)</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3 h-3 text-amber-300" />
                      <span>Local Standby Mode</span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="p-3.5 h-64 overflow-y-auto space-y-2.5 bg-slate-950/85">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`text-xs leading-relaxed px-3.5 py-2.5 rounded-2xl max-w-[85%] ${
                  m.sender === 'user'
                    ? 'ml-auto bg-indigo-600 text-white rounded-br-sm font-medium'
                    : 'mr-auto bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            ))}
            {isSending && (
              <div className="mr-auto bg-slate-900 border border-slate-800 text-cyan-300 text-xs px-3 py-2 rounded-2xl flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>Analyzing cashflow...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Dynamic Suggestion Chips */}
          <div className="px-3 py-2 bg-slate-900 border-t border-slate-800 flex gap-1.5 overflow-x-auto">
            {suggestions.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendMessage(chip)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-slate-950 hover:bg-indigo-950/60 border border-slate-800 hover:border-indigo-500/50 text-[10px] font-bold text-cyan-300 transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AI anything about your money..."
              className="flex-1 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
            />
            <button
              type="submit"
              disabled={isSending}
              className="p-2 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow active:scale-95 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Always-Available Floating Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="px-4 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white font-extrabold text-xs shadow-2xl shadow-fuchsia-600/40 border border-white/20 flex items-center gap-2 active:scale-95 transition-all"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span>Close AI</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <span>AI Advisor 24/7</span>
            <span
              className={`w-2 h-2 rounded-full ${
                serviceOnline ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </>
        )}
      </button>
    </div>
  );
}