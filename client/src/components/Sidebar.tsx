
import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send } from 'lucide-react';
import { toast } from 'sonner';
import { type Message, type Project, type Version } from '../types/index.ts';

interface SidebarProps {
  isMenuOpen: boolean;
  project: Project | null;
  setProject: React.Dispatch<React.SetStateAction<Project | null>>;
  isGenerating: boolean;
  setIsGenerating: React.Dispatch<React.SetStateAction<boolean>>;
}

const Sidebar: React.FC<SidebarProps> = ({
  isMenuOpen,
  project,
  setProject,
  isGenerating,
  setIsGenerating,
}) => {
  const [input, setInput] = useState<string>('');
  const messageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messageRef.current) {
      messageRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [project?.conversation?.length, isGenerating]);

  // Handle Mock Revision Submission (No Backend Required)
  const handleRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating || !project) return;

    const userPrompt = input;
    setInput('');
    setIsGenerating(true);

    // 1. Append User Message
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: userPrompt,
      projectId: project.id,
      timestamp: new Date().toISOString(),
    };

    setProject((prev) =>
      prev
        ? {
            ...prev,
            conversation: [...(prev.conversation || []), userMessage],
          }
        : null
    );

    // 2. Simulate AI Processing Delay (2 seconds)
    setTimeout(() => {
      const assistantMessage: Message = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: `Updated design based on your request: "${userPrompt}"`,
        projectId: project.id,
        timestamp: new Date().toISOString(),
      };

      setProject((prev) => {
        if (!prev) return null;
        const code = (prev.current_code ?? '').replace(
          '</body>',
          `<p style="text-align:center;color:#a5b4fc">Revision: ${userPrompt.replace(/[<>&]/g, '')}</p></body>`
        );
        const v: Version = {
          id: `v-${Date.now()}`,
          code,
          description: userPrompt,
          timestamp: new Date().toISOString(),
        };
        return {
          ...prev,
          current_code: code,
          current_version_index: v.id,
          versions: [...prev.versions, v],
          conversation: [...prev.conversation, assistantMessage],
        };
      });

      setIsGenerating(false);
      toast.success('UI updated!');
    }, 2000);
  };

  return (
    <div
      className={`h-full bg-gray-900 border-r border-gray-800 flex flex-col justify-between transition-all duration-300 ${
        isMenuOpen ? 'w-full sm:w-96' : 'w-0 sm:w-96 overflow-hidden'
      }`}
    >
      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {project?.conversation?.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-2 items-start ${
                isUser ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isUser && (
                <div className="p-1.5 rounded-lg bg-indigo-600 text-white shrink-0">
                  <Bot size={14} />
                </div>
              )}
              <div
                className={`p-3 rounded-xl max-w-[85%] leading-relaxed ${
                  isUser
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-gray-800 text-gray-200 border border-gray-700 rounded-bl-none'
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}

        {/* Loading Bounce Indicator */}
        {isGenerating && (
          <div className="flex gap-2 items-center text-gray-400 bg-gray-800/50 p-3 rounded-xl border border-gray-800 w-fit">
            <Bot size={16} className="text-indigo-400" />
            <div className="flex gap-1 items-center">
              <span className="size-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0s]" />
              <span className="size-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
              <span className="size-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}

        <div ref={messageRef} />
      </div>

      {/* Revision Prompt Form */}
      <form onSubmit={handleRevision} className="p-3 border-t border-gray-800 bg-gray-950 relative">
        <textarea
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a revision (e.g. Change button color to red)..."
          disabled={isGenerating}
          className="w-full p-3 pr-10 rounded-xl bg-gray-900 border border-gray-800 text-white text-xs placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={isGenerating || !input.trim()}
          className="absolute right-5 bottom-6 p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition disabled:opacity-40 cursor-pointer"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
};

export default Sidebar;
