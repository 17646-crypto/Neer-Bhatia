import React, { useState, useRef, useEffect } from 'react';
import { generateTextResponse } from '../services/geminiService';
import { Message, DinoViewMode } from '../types';
import ChatMessage from '../components/ChatMessage';
import ChatInput from '../components/ChatInput';

interface TextChatViewProps {
  setSecretViewMode: (mode: DinoViewMode) => void;
}

const TextChatView: React.FC<TextChatViewProps> = ({ setSecretViewMode }) => {
  const [messages, setMessages] = useState<Message[]>([
    { id: 'initial', text: "Hello! I'm CodeLingo. How can I help you with code or languages today?", sender: 'ai' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const [passwordPrompt, setPasswordPrompt] = useState<{ open: boolean, mode: DinoViewMode | null }>({ open: false, mode: null });
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    chatContainerRef.current?.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === 'neer123') {
      if (passwordPrompt.mode) {
        setSecretViewMode(passwordPrompt.mode);
      }
      setPasswordPrompt({ open: false, mode: null });
      setPasswordInput('');
      setPasswordError(null);
    } else {
      setPasswordError('Access Denied. Incorrect password.');
      setPasswordInput('');
    }
  };

  const handleSendMessage = async (
    prompt: string, 
    isThinking: boolean, 
    useSearch: boolean,
    isLowLatency: boolean
  ) => {
    const trimmedPrompt = prompt.trim().toLowerCase();
    if (trimmedPrompt === '67') {
      setPasswordPrompt({ open: true, mode: DinoViewMode.GAME });
      return;
    }
    if (trimmedPrompt === '/console' || trimmedPrompt === 'console') {
      setPasswordPrompt({ open: true, mode: DinoViewMode.CONSOLE });
      return;
    }
    
    if (!prompt.trim()) return;

    const userMessage: Message = { id: Date.now().toString(), text: prompt, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      const response = await generateTextResponse(prompt, isThinking, useSearch, isLowLatency);
      
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const sources = groundingChunks
          ?.filter(chunk => chunk.web?.uri)
          .map(chunk => ({ title: chunk.web.title, uri: chunk.web.uri })) ?? [];
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.text,
        sender: 'ai',
        sources: sources.length > 0 ? sources : undefined
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(errorMessage);
      const aiError: Message = {
        id: (Date.now() + 1).toString(),
        text: `Oops! Something went wrong. ${errorMessage}`,
        sender: 'ai'
      };
      setMessages(prev => [...prev, aiError]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black p-4 relative">
       {passwordPrompt.open && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-900 border-2 border-red-500 rounded-lg shadow-2xl p-6 w-full max-w-sm">
            <h2 className="text-xl font-bold text-red-500 mb-4 text-center">Authentication Required</h2>
            <p className="text-gray-400 mb-4 text-center text-sm">Enter the password to access this feature.</p>
            <form onSubmit={handlePasswordSubmit}>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full bg-black border border-red-900/50 rounded-md px-3 py-2 text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="Password"
                autoFocus
              />
              {passwordError && <p className="text-red-400 text-sm mt-2 text-center">{passwordError}</p>}
              <div className="flex justify-end gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordPrompt({ open: false, mode: null });
                    setPasswordInput('');
                    setPasswordError(null);
                  }}
                  className="px-4 py-2 rounded-md bg-gray-700 text-white hover:bg-gray-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-red-600 text-white hover:bg-red-500 font-bold"
                >
                  Unlock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <div ref={chatContainerRef} className="flex-1 overflow-y-auto pr-2 space-y-4">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} />
        ))}
        {isLoading && (
          <div className="flex justify-start">
              <div className="bg-gray-900 rounded-lg p-3 max-w-lg animate-pulse border border-red-900/50">
                  <div className="h-4 bg-red-900 rounded w-24"></div>
              </div>
          </div>
        )}
      </div>
      <div className="mt-4">
        <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
        {error && <p className="text-red-400 text-sm mt-2 text-center">{error}</p>}
      </div>
    </div>
  );
};

export default TextChatView;