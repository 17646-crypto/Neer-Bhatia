
import React, { useState } from 'react';
import { Message } from '../types';
import { textToSpeech } from '../services/geminiService';
import { decode, decodeAudioData } from '../utils/audioUtils';

interface ChatMessageProps {
  message: Message;
}

const UserIcon = () => (
    <div className="w-8 h-8 rounded-full bg-gray-700 border-2 border-red-500 flex items-center justify-center font-bold text-white flex-shrink-0">U</div>
);

const AiIcon = () => (
    <div className="w-8 h-8 rounded-full bg-red-500 shadow-lg shadow-red-500/50 flex items-center justify-center font-bold text-white flex-shrink-0">AI</div>
);

const SpeakerIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1zM4 7a1 1 0 011-1h2a1 1 0 110 2H5a1 1 0 01-1-1zm12 0a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1zM7 15a1 1 0 100-2h2a1 1 0 100 2H7z" />
    </svg>
);

const LoadingSpinner = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
    const [isSpeaking, setIsSpeaking] = useState(false);

    const handlePlayAudio = async () => {
        setIsSpeaking(true);
        try {
            const base64Audio = await textToSpeech(message.text);
            const audioData = decode(base64Audio);
            
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            const audioBuffer = await decodeAudioData(audioData, audioContext, 24000, 1);
            
            const source = audioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContext.destination);
            source.start();
            source.onended = () => setIsSpeaking(false);
        } catch (error) {
            console.error("Error playing audio:", error);
            setIsSpeaking(false);
        }
    };

    const isUser = message.sender === 'user';
    const alignClass = isUser ? 'justify-end' : 'justify-start';
    const bubbleColor = isUser ? 'bg-gray-800' : 'bg-gray-900 border border-red-900/50';

    return (
        <div className={`flex items-start gap-3 ${alignClass}`}>
            {!isUser && <AiIcon />}
            <div className={`flex flex-col max-w-xl ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`rounded-lg p-3 text-white ${bubbleColor}`}>
                    <p className="whitespace-pre-wrap">{message.text}</p>
                    {message.sender === 'ai' && (
                        <div className="mt-2">
                             <button
                                onClick={handlePlayAudio}
                                disabled={isSpeaking}
                                className="p-1 rounded-full bg-gray-800 hover:bg-red-600 transition-colors disabled:opacity-50"
                                aria-label="Read aloud"
                            >
                                {isSpeaking ? <LoadingSpinner /> : <SpeakerIcon />}
                            </button>
                        </div>
                    )}
                </div>
                {message.sources && message.sources.length > 0 && (
                    <div className="mt-2 text-xs text-gray-400">
                        <h4 className="font-bold mb-1">Sources:</h4>
                        <ul className="space-y-1">
                            {message.sources.map((source, index) => (
                                <li key={index} className="truncate">
                                    <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-red-400 hover:underline hover:text-red-300">
                                        {source.title}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            {isUser && <UserIcon />}
        </div>
    );
};

export default ChatMessage;