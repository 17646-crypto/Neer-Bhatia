import React, { useState, useRef, useEffect } from 'react';
import { generateImage } from '../services/geminiService';
import { DinoViewMode } from '../types';

interface DinoGameViewProps {
  initialMode: DinoViewMode;
  setSecretViewMode: (mode: DinoViewMode | null) => void;
}

const DinoGameView: React.FC<DinoGameViewProps> = ({ initialMode, setSecretViewMode }) => {
  // Game state
  const [isAutoMode, setIsAutoMode] = useState(false);
  const [initialCommand, setInitialCommand] = useState('');

  // View management
  const [viewMode, setViewMode] = useState<DinoViewMode>(initialMode);

  // Console state
  const [consoleHistory, setConsoleHistory] = useState<string[]>([]);
  const [consoleInput, setConsoleInput] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  // PixelGen state
  const [isPixelGenLoading, setIsPixelGenLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [pixelGenPrompt, setPixelGenPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [pixelGenError, setPixelGenError] = useState<string | null>(null);

  // Forum state
  const [forumMessage, setForumMessage] = useState('');
  const [isForumSubmitted, setIsForumSubmitted] = useState(false);

  // Web Browser state
  const [browserUrl, setBrowserUrl] = useState('https://www.google.com/webhp?igu=1');
  const [browserInput, setBrowserInput] = useState('https://www.google.com');

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consoleHistory]);
  
  useEffect(() => {
    if (initialMode === DinoViewMode.CONSOLE) {
      setConsoleHistory(['Terminal activated.', 'Type `help` for a list of commands.']);
    }
  }, [initialMode]);

  useEffect(() => {
    if (isPixelGenLoading) {
      setLoadingProgress(0);
      const interval = setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              setIsPixelGenLoading(false);
              setViewMode(DinoViewMode.PIXEL_GEN);
            }, 500);
            return 100;
          }
          return prev + Math.random() * 5 + 1;
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [isPixelGenLoading]);
  
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Tab') {
            event.preventDefault();
            setViewMode(DinoViewMode.CONSOLE);
        }
    };

    if (viewMode === DinoViewMode.FPS_GAME || viewMode === DinoViewMode.WEB_BROWSER || viewMode === DinoViewMode.SUBWAY_SURFERS) {
        window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
        window.removeEventListener('keydown', handleKeyDown);
    };
  }, [viewMode]);

  const handleInitialCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = initialCommand.toLowerCase().trim();
    if (cmd === 'automode') {
      setIsAutoMode(true);
    } else if (cmd === '/console' || cmd === 'console') {
      setViewMode(DinoViewMode.CONSOLE);
      setConsoleHistory(['Terminal activated.', 'Type `help` for a list of commands.']);
    }
    setInitialCommand('');
  };
  
  const addHistory = (text: string) => setConsoleHistory(prev => [...prev, text]);

  const handleConsoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = consoleInput.trim();
    if (!cmd) return;

    addHistory(`> ${cmd}`);
    setConsoleInput('');

    if (isAuthenticating) {
      if (cmd.toLowerCase() === 'neerrules') {
        setTimeout(() => addHistory('Password correct. Access granted.'), 200);
        setIsAuthenticated(true);
      } else {
        setTimeout(() => addHistory('Password incorrect. Access denied.'), 200);
      }
      setIsAuthenticating(false);
      return;
    }
    
    switch (cmd.toLowerCase()) {
      case 'help':
        addHistory('Available commands:');
        addHistory('  /load_admin.exe  - Initiate admin access protocol.');
        addHistory('  /admin_forum     - Access the admin message board.');
        addHistory('  clear            - Clear the console history.');
        if (isAuthenticated) {
          addHistory('  /import_pixelgen - [ADMIN] Load the image generation module.');
          addHistory('  /fps.system_import - [ADMIN] Import FPS simulation.');
          addHistory('  /enter_internet.web - [ADMIN] Open embedded web browser.');
          addHistory('  /surfer.exe      - [ADMIN] Launch Subway Surfers.');
        }
        break;
      case '/load_admin.exe':
        addHistory('Initiating secure connection...');
        setTimeout(() => addHistory('Encrypting handshake...'), 500);
        setTimeout(() => addHistory('Connection established.'), 1000);
        setTimeout(() => {
          addHistory('Password:');
          setIsAuthenticating(true);
        }, 1200);
        break;
      case '/import_pixelgen':
        if (isAuthenticated) {
          addHistory('Admin authorized. Loading PixelGen module...');
          setIsPixelGenLoading(true);
        } else {
          addHistory('Error: Permission denied. Admin access required.');
        }
        break;
       case '/fps.system_import':
        if (isAuthenticated) {
          addHistory('Admin authorized. Importing FPS module...');
          setTimeout(() => addHistory('Engaging Deadshot.io protocol.'), 500);
          setTimeout(() => setViewMode(DinoViewMode.FPS_GAME), 1000);
        } else {
          addHistory('Error: Permission denied. Admin access required.');
        }
        break;
      case '/enter_internet.web':
        if (isAuthenticated) {
            addHistory('Admin authorized. Entering the web...');
            setTimeout(() => addHistory('Connection established. Press [Tab] to exit.'), 500);
            setTimeout(() => setViewMode(DinoViewMode.WEB_BROWSER), 1000);
        } else {
            addHistory('Error: Permission denied. Admin access required.');
        }
        break;
      case '/surfer.exe':
        if (isAuthenticated) {
          addHistory('Admin authorized. Launching Subway Surfers...');
          setTimeout(() => addHistory('Boarding train...'), 500);
          setTimeout(() => setViewMode(DinoViewMode.SUBWAY_SURFERS), 1000);
        } else {
          addHistory('Error: Permission denied. Admin access required.');
        }
        break;
      case '/admin_forum':
        setViewMode(DinoViewMode.FORUM);
        break;
      case 'clear':
        setConsoleHistory([]);
        break;
      default:
        addHistory(`Command not found: ${cmd}`);
    }
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!pixelGenPrompt.trim()) return;

      setIsGenerating(true);
      setGeneratedImage(null);
      setPixelGenError(null);

      try {
          const base64Data = await generateImage(pixelGenPrompt);
          setGeneratedImage(`data:image/png;base64,${base64Data}`);
      } catch (err) {
          const msg = err instanceof Error ? err.message : 'An unknown error occurred';
          setPixelGenError(`Generation failed: ${msg}`);
      } finally {
          setIsGenerating(false);
      }
  };

  const handleDownloadImage = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `pixelgen-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleForumSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsForumSubmitted(true);
  }

  const renderContent = () => {
    if (isPixelGenLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-green-400 font-mono">
            <p className="mb-4">Importing PixelGen Module...</p>
            <div className="w-full max-w-md bg-black border border-green-700 rounded-full h-6">
                <div className="bg-green-500 h-full rounded-full transition-all duration-100" style={{ width: `${Math.min(loadingProgress, 100)}%` }}></div>
            </div>
            <p className="mt-4 text-2xl">{Math.floor(Math.min(loadingProgress, 100))}%</p>
        </div>
      );
    }
    
    switch (viewMode) {
      case DinoViewMode.CONSOLE:
        return (
          <div className="flex-1 flex flex-col bg-black/80 rounded-md overflow-hidden p-2 font-mono text-sm">
            <div className="flex-1 overflow-y-auto text-green-400 whitespace-pre-wrap break-words">
              {consoleHistory.map((line, i) => <p key={i}>{line}</p>)}
              <div ref={consoleEndRef} />
            </div>
            <form onSubmit={handleConsoleSubmit} className="flex items-center gap-2 mt-2">
              <span className="text-green-400 font-bold">&gt;</span>
              <input
                type={isAuthenticating ? 'password' : 'text'}
                value={consoleInput}
                onChange={(e) => setConsoleInput(e.target.value)}
                className="flex-1 bg-transparent text-green-400 focus:outline-none"
                autoFocus
                onFocus={(e) => e.target.scrollIntoView()}
              />
            </form>
          </div>
        );
      case DinoViewMode.PIXEL_GEN:
        return (
           <div className="flex-1 flex flex-col items-center p-4 text-center">
                <h3 className="text-2xl font-bold text-red-500 mb-4">PixelGen Image Generator</h3>
                <form onSubmit={handleGenerateImage} className="w-full max-w-xl flex gap-2 mb-4">
                    <input
                        type="text"
                        value={pixelGenPrompt}
                        onChange={(e) => setPixelGenPrompt(e.target.value)}
                        placeholder="Describe an image to generate..."
                        className="flex-1 bg-black border border-red-900/50 rounded-md px-3 py-2 text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                        disabled={isGenerating}
                    />
                    <button type="submit" className="bg-red-600 text-white px-5 py-2 rounded-md hover:bg-red-500 font-bold disabled:opacity-50" disabled={isGenerating || !pixelGenPrompt.trim()}>
                        {isGenerating ? 'Generating...' : 'Generate'}
                    </button>
                </form>
                <div className="flex-1 w-full max-w-xl flex flex-col items-center justify-center bg-black/50 rounded-lg border border-red-900/50 p-2">
                    {isGenerating && <div className="text-white">Generating your masterpiece...</div>}
                    {pixelGenError && <p className="text-red-400">{pixelGenError}</p>}
                    {generatedImage && (
                        <>
                            <img src={generatedImage} alt="Generated by AI" className="max-w-full max-h-full object-contain rounded-md" />
                            <button onClick={handleDownloadImage} className="mt-2 bg-green-600 text-white px-4 py-1 rounded-md hover:bg-green-500 text-sm font-bold">
                                Download
                            </button>
                        </>
                    )}
                </div>
            </div>
        );
       case DinoViewMode.FORUM:
        return (
          <div className="flex-1 flex flex-col items-center p-4 text-center">
            <h3 className="text-2xl font-bold text-red-500 mb-4">Admin Forum</h3>
            {isForumSubmitted ? (
              <div className="m-auto text-green-400">
                <h4 className="text-xl">Message Sent!</h4>
                <p>Thank you. The admin will review your message shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleForumSubmit} className="w-full max-w-xl flex flex-col gap-4">
                <textarea
                  value={forumMessage}
                  onChange={(e) => setForumMessage(e.target.value)}
                  placeholder="Leave a message for the admin..."
                  className="flex-1 bg-black border border-red-900/50 rounded-md px-3 py-2 text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500 h-48 resize-none"
                  required
                />
                <button type="submit" className="bg-red-600 text-white px-5 py-2 rounded-md hover:bg-red-500 font-bold">
                  Submit Message
                </button>
              </form>
            )}
          </div>
        );
      case DinoViewMode.FPS_GAME:
        return (
            <div className="flex-1 flex flex-col relative bg-black">
                <p className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/80 text-white px-3 py-1 rounded-md animate-pulse z-10 text-sm">
                    Press [Tab] to exit simulation.
                </p>
                <iframe
                    src="https://deadshot.io/"
                    className="w-full h-full border-0 rounded-md"
                    title="Deadshot.io Game"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                />
            </div>
        );
      case DinoViewMode.WEB_BROWSER:
        return (
            <div className="flex-1 flex flex-col relative bg-black gap-2">
                <div className="flex items-center gap-2 flex-shrink-0">
                    <form onSubmit={(e) => { e.preventDefault(); setBrowserUrl(browserInput); }} className="flex-1 flex gap-2">
                        <input
                          type="text"
                          value={browserInput}
                          onChange={(e) => setBrowserInput(e.target.value)}
                          className="flex-1 bg-black border border-red-900/50 rounded-md px-3 py-1 text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-red-500"
                          placeholder="Enter URL and press Enter"
                        />
                        <button type="submit" className="bg-red-600 text-white px-4 py-1 rounded-md hover:bg-red-500 font-bold">Go</button>
                    </form>
                </div>
                <p className="absolute top-14 left-1/2 -translate-x-1/2 bg-black/80 text-white px-3 py-1 rounded-md animate-pulse z-10 text-sm">
                    Press [Tab] to exit browser.
                </p>
                <iframe
                    src={browserUrl}
                    className="w-full h-full border-0 rounded-md"
                    title="Embedded Web Browser"
                    sandbox="allow-forms allow-scripts allow-same-origin allow-popups"
                />
            </div>
        );
      case DinoViewMode.SUBWAY_SURFERS:
        return (
            <div className="flex-1 flex flex-col relative bg-black">
                <p className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/80 text-white px-3 py-1 rounded-md animate-pulse z-10 text-sm">
                    Press [Tab] to exit game.
                </p>
                <iframe
                    src="https://raw.githack.com/3kh0/3kh0-assets/main/subway-surfers/index.html"
                    className="w-full h-full border-0 rounded-md"
                    title="Subway Surfers Game"
                    allow="autoplay; fullscreen"
                    allowFullScreen
                />
            </div>
        );
      case DinoViewMode.GAME:
      default:
        return (
          <>
            <div className="mb-4">
              {isAutoMode ? (
                <p className="text-center text-sm text-green-400 font-bold mt-3 animate-pulse">AUTOMODE ACTIVATED</p>
              ) : (
                <>
                  <form onSubmit={handleInitialCommandSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={initialCommand}
                      onChange={(e) => setInitialCommand(e.target.value)}
                      placeholder="Enter command... (e.g. /console)"
                      className="flex-1 bg-black border border-red-900/50 rounded-md px-3 py-1 text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <button type="submit" className="bg-red-600 text-white px-4 py-1 rounded-md hover:bg-red-500 font-bold" disabled={!initialCommand.trim()}>Execute</button>
                  </form>
                  <p className="text-center text-xs text-gray-500 mt-2">Press [Space] in the game below to start. You found the easter egg!</p>
                </>
              )}
            </div>
            <div className="flex-1 bg-gray-200 rounded-md overflow-hidden">
              <iframe
                src={isAutoMode ? "https://www.youtube.com/embed/k3n-9V5bQz8?autoplay=1&controls=0&loop=1&playlist=k3n-9V5bQz8&mute=1" : "https://chromedino.com/"}
                className="w-full h-full border-0"
                title="Dino Game"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50"
      aria-modal="true"
      role="dialog"
    >
      <div className="bg-gray-900 border-2 border-red-500 rounded-lg shadow-2xl shadow-red-500/30 w-11/12 h-5/6 flex flex-col p-4">
        <div className="flex justify-between items-center mb-4 flex-shrink-0">
          <h2 className="text-xl font-bold text-red-500 animate-pulse tracking-wider">
            [SECRET PAGE UNLOCKED]
          </h2>
          <button
            onClick={() => setSecretViewMode(null)}
            className="text-gray-400 hover:text-white bg-red-800 hover:bg-red-600 rounded-full w-8 h-8 flex items-center justify-center transition-colors text-2xl font-bold"
            aria-label="Close secret page"
          >
            &times;
          </button>
        </div>
        {renderContent()}
      </div>
    </div>
  );
};

export default DinoGameView;