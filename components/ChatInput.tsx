
import React, { useState } from 'react';

interface ChatInputProps {
  onSendMessage: (prompt: string, isThinking: boolean, useSearch: boolean, isLowLatency: boolean) => void;
  isLoading: boolean;
}

const SendIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
);

const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [prompt, setPrompt] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [isLowLatency, setIsLowLatency] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSendMessage(prompt, isThinking, useSearch, isLowLatency);
    setPrompt('');
  };

  const ToggleButton = ({ isEnabled, onClick, label, enabledColor, icon }: { isEnabled: boolean; onClick: () => void; label: string; enabledColor: string; icon: React.ReactNode }) => (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-1 text-xs font-semibold rounded-full transition-all duration-200 ${
        isEnabled
          ? `${enabledColor} text-white`
          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
      }`}
      title={label}
    >
      {icon} {label}
    </button>
  );

  return (
    <div className="bg-gray-900/50 border border-red-900/50 p-4 rounded-lg shadow-inner">
      <form onSubmit={handleSubmit}>
        <div className="flex items-start gap-2 bg-black rounded-lg p-2">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask a question about code or languages..."
            className="flex-1 bg-transparent text-white placeholder-gray-600 focus:outline-none resize-none"
            rows={2}
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !prompt.trim()}
            className="p-2 rounded-full bg-red-600 text-white disabled:bg-gray-800 disabled:opacity-50 hover:bg-red-500 transition-colors self-end"
            aria-label="Send message"
          >
            <SendIcon />
          </button>
        </div>
      </form>
      <div className="flex items-center justify-center gap-4 mt-3 pt-2 border-t border-red-900/50">
        <ToggleButton 
          isEnabled={isThinking}
          onClick={() => setIsThinking(!isThinking)}
          label="Thinking Mode"
          enabledColor="bg-red-600"
          icon={<span role="img" aria-label="brain">🧠</span>}
        />
        <ToggleButton 
          isEnabled={useSearch}
          onClick={() => setUseSearch(!useSearch)}
          label="Search Web"
          enabledColor="bg-red-600"
          icon={<span role="img" aria-label="globe">🌐</span>}
        />
         <ToggleButton 
          isEnabled={isLowLatency}
          onClick={() => setIsLowLatency(!isLowLatency)}
          label="Quick Fix"
          enabledColor="bg-red-600"
          icon={<span role="img" aria-label="zap">⚡</span>}
        />
      </div>
    </div>
  );
};

export default ChatInput;