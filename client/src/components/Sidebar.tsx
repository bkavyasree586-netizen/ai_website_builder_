import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, X, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { type Message, type Project } from '../types';
import { getProject, reviseProject } from '../lib/api';
import { getApiErrorMessage } from '../lib/axios';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  setProject: React.Dispatch<React.SetStateAction<Project | null>>;
  isGenerating: boolean;
  setIsGenerating: React.Dispatch<React.SetStateAction<boolean>>;
}

const suggestions = ['Make it dark themed', 'Add a pricing section', 'Make the buttons rounded'];

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  project,
  setProject,
  isGenerating,
  setIsGenerating,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const optimisticIdRef = useRef(0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [project?.conversation.length, isGenerating]);

  const sendRevision = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || isGenerating || !project) return;

    optimisticIdRef.current += 1;
    const optimisticId = `m-${optimisticIdRef.current}`;
    const userMsg: Message = {
      id: optimisticId,
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    };

    setInput('');
    setIsGenerating(true);
    setProject((prev) =>
      prev ? { ...prev, conversation: [...prev.conversation, userMsg] } : prev
    );

    try {
      const res = await reviseProject(project.id, prompt);

      try {
        const refreshed = await getProject(project.id);
        setProject(refreshed);
      } catch (error) {
        setProject((prev) => {
          if (!prev) return prev;
          const reply: Message = {
            id: `m-${Date.now() + 1}`,
            role: 'assistant',
            content: `Applied changes: ${prompt}`,
            timestamp: new Date().toISOString(),
          };
          return {
            ...prev,
            current_code: res.project.current_code || prev.current_code,
            current_version_index:
              res.project.current_version_index || prev.current_version_index,
            conversation: [...prev.conversation, reply],
          };
        });
        toast.warning(
          `Website updated, but the full project could not be refreshed: ${getApiErrorMessage(error)}`
        );
      }

      toast.success(res.message || 'Website updated');
    } catch (err) {
      setProject((prev) =>
        prev
          ? {
              ...prev,
              conversation: prev.conversation.filter((m) => m.id !== optimisticId),
            }
          : prev
      );
      setInput(prompt);
      toast.error(getApiErrorMessage(err, 'Failed to revise website'));
    } finally {
      setIsGenerating(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendRevision(input);
    }
  };

  return (
    <aside
      className={`shrink-0 overflow-hidden bg-gray-900 transition-all duration-300
        max-sm:absolute max-sm:inset-y-0 max-sm:left-0 max-sm:z-40
        ${isOpen ? 'w-full border-r border-gray-800 sm:w-96' : 'w-0'}`}
    >
      {/* Fixed-width inner box so content doesn't squash while the panel animates */}
      <div className="flex h-full w-full flex-col sm:w-96">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-600 p-1.5"><Sparkles size={14} /></div>
            <div>
              <p className="text-sm font-semibold">AI Assistant</p>
              <p className="text-[10px] text-gray-500">Describe a change, I'll apply it</p>
            </div>
          </div>
          <button onClick={onClose} title="Close chat" className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-800 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {project?.conversation.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex items-start gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && <div className="shrink-0 rounded-lg bg-indigo-600 p-1.5"><Bot size={14} /></div>}
                <div className={`max-w-[85%] rounded-2xl p-3 leading-relaxed ${
                  isUser ? 'rounded-br-sm bg-indigo-600 text-white' : 'rounded-bl-sm border border-gray-700 bg-gray-800 text-gray-200'
                }`}>
                  {msg.content}
                </div>
              </div>
            );
          })}

          {isGenerating && (
            <div className="flex w-fit items-center gap-2 rounded-xl border border-gray-800 bg-gray-800/50 p-3 text-gray-400">
              <Bot size={16} className="text-indigo-400" />
              <span className="size-1.5 animate-bounce rounded-full bg-indigo-400" />
              <span className="size-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:0.2s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:0.4s]" />
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-800 bg-gray-950 p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button key={s} onClick={() => void sendRevision(s)} disabled={isGenerating}
                className="rounded-full border border-gray-800 bg-gray-900 px-2.5 py-1 text-[11px] text-gray-400 transition hover:border-indigo-500 hover:text-white disabled:opacity-40">
                {s}
              </button>
            ))}
          </div>
          <div className="relative">
            <textarea
              rows={3} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown}
              disabled={isGenerating} placeholder="Describe a change… (Enter to send, Shift+Enter for new line)"
              className="w-full resize-none rounded-xl border border-gray-800 bg-gray-900 p-3 pr-12 text-xs text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
            />
            <button onClick={() => void sendRevision(input)} disabled={isGenerating || !input.trim()}
              className="absolute bottom-3 right-3 rounded-lg bg-indigo-600 p-2 text-white transition hover:bg-indigo-700 disabled:opacity-40">
              <Send size={14} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
