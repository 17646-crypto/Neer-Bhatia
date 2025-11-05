
import React from 'react';

export const Header: React.FC = () => (
  <header className="p-4 border-b border-red-900/50 shadow-lg shadow-red-900/20 bg-black/50 backdrop-blur-sm">
    <h1 className="text-xl font-bold text-red-500 tracking-wider animate-pulse">
      <span role="img" aria-label="brain" className="mr-2">🧠</span> CodeLingo AI Tutor
    </h1>
  </header>
);