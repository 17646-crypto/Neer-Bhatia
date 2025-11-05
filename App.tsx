
import React, { useState } from 'react';
import TextChatView from './views/TextChatView';
import LiveConversationView from './views/LiveConversationView';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { View, DinoViewMode } from './types';
import DinoGameView from './views/DinoGameView';


const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.TEXT_CHAT);
  const [secretViewMode, setSecretViewMode] = useState<DinoViewMode | null>(null);

  return (
    <div className="flex h-screen bg-black text-gray-200 font-mono">
      <Sidebar currentView={currentView} setCurrentView={setCurrentView} />
      <div className="flex flex-col flex-1">
        <Header />
        <main className="flex-1 overflow-y-auto relative">
          {currentView === View.TEXT_CHAT && <TextChatView setSecretViewMode={setSecretViewMode} />}
          {currentView === View.LIVE_CONVERSATION && <LiveConversationView />}
        </main>
      </div>
      {secretViewMode && <DinoGameView initialMode={secretViewMode} setSecretViewMode={setSecretViewMode} />}
    </div>
  );
};

export default App;
