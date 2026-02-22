/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Send, Scale, Shield, Gavel, BookOpen, Search, User, Bot, Trash2, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { sendMessageStream } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const history = messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.content }],
      }));

      let assistantContent = '';
      const stream = sendMessageStream(userMessage.content, history);

      // Add a placeholder message for the assistant
      setMessages((prev) => [
        ...prev,
        { role: 'model', content: '', timestamp: new Date() },
      ]);

      for await (const chunk of stream) {
        const text = chunk.text || '';
        assistantContent += text;
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = assistantContent;
          return newMessages;
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          content: 'Desculpe, ocorreu um erro técnico ao processar sua consulta. Por favor, tente novamente em instantes.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    if (window.confirm('Deseja realmente limpar o histórico da consulta?')) {
      setMessages([]);
    }
  };

  return (
    <div className="flex h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-72 bg-white border-r border-black/5 shadow-sm">
        <div className="p-6 border-bottom border-black/5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-[#1a1a1a] rounded-xl flex items-center justify-center text-white">
              <Scale size={20} />
            </div>
            <div>
              <h1 className="font-semibold text-lg tracking-tight">Théo</h1>
              <p className="text-[10px] uppercase tracking-widest text-[#9e9e9e] font-medium">Consultor Jurídico</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <div className="px-3 py-2 text-[11px] font-semibold text-[#9e9e9e] uppercase tracking-wider">Especialidades</div>
          <SidebarItem icon={<Shield size={16} />} label="Direito Público" />
          <SidebarItem icon={<Gavel size={16} />} label="Direito Privado" />
          <SidebarItem icon={<BookOpen size={16} />} label="Legislação Especial" />
          <SidebarItem icon={<Search size={16} />} label="Consultas Recentes" />
        </nav>

        <div className="p-4 border-t border-black/5">
          <button
            onClick={clearChat}
            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 size={16} />
            Limpar Histórico
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full relative">
        {/* Header (Mobile) */}
        <header className="md:hidden flex items-center justify-between p-4 bg-white border-b border-black/5">
          <div className="flex items-center gap-2">
            <Scale size={20} className="text-[#1a1a1a]" />
            <span className="font-semibold">Théo</span>
          </div>
          <button onClick={clearChat} className="p-2 text-red-600">
            <Trash2 size={18} />
          </button>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-6">
              <div className="w-20 h-20 bg-white shadow-md rounded-3xl flex items-center justify-center text-[#1a1a1a] mb-4">
                <Scale size={40} />
              </div>
              <h2 className="text-3xl font-light tracking-tight">Como posso auxiliar em sua <span className="italic font-serif">questão jurídica</span> hoje?</h2>
              <p className="text-[#9e9e9e] text-sm leading-relaxed">
                Sou Théo, seu consultor jurídico especializado. Posso ajudar com dúvidas sobre Direito Civil, Penal, Trabalhista, Tributário e muito mais, sempre fundamentado na legislação brasileira.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                <QuickAction onClick={() => setInput("Quais são os direitos básicos do consumidor no CDC?")} label="Direitos do Consumidor" />
                <QuickAction onClick={() => setInput("Como funciona a LGPD para pequenas empresas?")} label="Dúvidas sobre LGPD" />
                <QuickAction onClick={() => setInput("Explique a diferença entre Lei Complementar e Ordinária.")} label="Hierarquia das Normas" />
                <QuickAction onClick={() => setInput("Quais os prazos prescricionais no Direito Civil?")} label="Prazos e Prescrição" />
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex gap-4 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-2 duration-300",
                  msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm",
                  msg.role === 'user' ? "bg-indigo-600 text-white" : "bg-white text-[#1a1a1a]"
                )}>
                  {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div className={cn(
                  "flex flex-col space-y-1",
                  msg.role === 'user' ? "items-end" : "items-start"
                )}>
                  <div className={cn(
                    "px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm",
                    msg.role === 'user' 
                      ? "bg-indigo-600 text-white rounded-tr-none" 
                      : "bg-white text-[#1a1a1a] rounded-tl-none border border-black/5"
                  )}>
                    <div className="markdown-body prose prose-sm max-w-none prose-p:leading-relaxed prose-headings:mb-2 prose-headings:mt-4">
                      <Markdown>{msg.content}</Markdown>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#9e9e9e] px-1">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))
          )}
          {isLoading && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex gap-4 max-w-4xl mx-auto">
              <div className="w-8 h-8 rounded-lg bg-white text-[#1a1a1a] flex items-center justify-center shrink-0 shadow-sm border border-black/5">
                <Loader2 size={16} className="animate-spin" />
              </div>
              <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-black/5 shadow-sm">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-[#9e9e9e] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-[#9e9e9e] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-[#9e9e9e] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-8 bg-gradient-to-t from-[#f5f5f5] via-[#f5f5f5] to-transparent">
          <form
            onSubmit={handleSend}
            className="max-w-4xl mx-auto relative group"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Descreva sua dúvida jurídica aqui..."
              className="w-full bg-white border border-black/10 rounded-2xl px-6 py-4 pr-16 shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-[#9e9e9e]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#1a1a1a] text-white rounded-xl flex items-center justify-center hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md"
            >
              <Send size={18} />
            </button>
          </form>
          <p className="text-center text-[10px] text-[#9e9e9e] mt-4 uppercase tracking-widest font-medium">
            Théo AI - Consultoria Jurídica Digital • Fundamentado na Legislação Brasileira
          </p>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button className="flex items-center gap-3 w-full px-3 py-2 text-sm text-[#4a4a4a] hover:bg-black/5 rounded-lg transition-colors text-left group">
      <span className="text-[#9e9e9e] group-hover:text-[#1a1a1a] transition-colors">{icon}</span>
      <span className="font-medium">{label}</span>
    </button>
  );
}

function QuickAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="bg-white border border-black/5 px-4 py-3 rounded-xl text-sm font-medium text-[#4a4a4a] hover:border-indigo-500 hover:text-indigo-600 transition-all text-left shadow-sm hover:shadow-md"
    >
      {label}
    </button>
  );
}
