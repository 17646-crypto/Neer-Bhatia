
import React from 'react';
import { View } from '../types';

interface SidebarProps {
  currentView: View;
  setCurrentView: (view: View) => void;
}

const ChatIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
);

const MicIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
);


export const Sidebar: React.FC<SidebarProps> = ({ currentView, setCurrentView }) => {
  const navItems = [
    { id: View.TEXT_CHAT, label: 'Text Chat', icon: <ChatIcon /> },
    { id: View.LIVE_CONVERSATION, label: 'Live Conversation', icon: <MicIcon /> },
  ];

  return (
    <nav className="w-64 bg-gray-900/50 p-4 border-r border-red-900/50 flex flex-col">
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-red-700 mb-4 uppercase tracking-widest">Modes</h2>
        <ul>
          {navItems.map(item => (
            <li key={item.id}>
        
              <button
                onClick={() => setCurrentView(item.id)}
                className={`w-full flex items-center p-3 my-1 rounded-lg transition-all duration-200 ${
                  currentView === item.id 
                    ? 'bg-red-600 text-white shadow-lg shadow-red-500/50' 
                    : 'text-gray-400 hover:bg-red-900/50 hover:text-red-400'
                }`}
              >
                {item.icon}
                <span className="ml-4 font-medium">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-auto text-center text-gray-500 text-sm opacity-50">
        <p>Made by Neer Studios</p>
      </div>
    </nav>
  );
};