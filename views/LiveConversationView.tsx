
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { startLiveConversation, closeLiveSession, getLiveSession } from '../services/geminiService';
import { createPcmBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { Transcript } from '../types';
import { LiveServerMessage } from '@google/genai';

const MicIcon = ({ isListening }: { isListening: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-12 w-12 transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-red-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
);

const LiveConversationView: React.FC = () => {
    const [isActive, setIsActive] = useState(false);
    const [status, setStatus] = useState('Idle');
    const [transcripts, setTranscripts] = useState<Transcript[]>([]);

    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    
    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef(new Set<AudioBufferSourceNode>());

    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');

    const stopAudioProcessing = useCallback(() => {
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            inputAudioContextRef.current.close();
        }
    }, []);

    const handleStop = useCallback(async () => {
        setIsActive(false);
        setStatus('Idle');
        stopAudioProcessing();
        await closeLiveSession();
        // Stop any currently playing audio
        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        nextStartTimeRef.current = 0;
    }, [stopAudioProcessing]);


    const handleMessage = useCallback(async (message: LiveServerMessage) => {
        const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
        if (base64Audio && outputAudioContextRef.current) {
            const outputCtx = outputAudioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
            const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
            
            const source = outputCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputCtx.destination);
            
            source.onended = () => audioSourcesRef.current.delete(source);
            
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;
            audioSourcesRef.current.add(source);
        }

        if (message.serverContent?.interrupted) {
            audioSourcesRef.current.forEach(source => source.stop());
            audioSourcesRef.current.clear();
            nextStartTimeRef.current = 0;
        }
        
        if (message.serverContent?.outputTranscription) {
            currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
        } else if (message.serverContent?.inputTranscription) {
            currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
        }
        
        if(message.serverContent?.turnComplete) {
            const userText = currentInputTranscriptionRef.current.trim();
            const aiText = currentOutputTranscriptionRef.current.trim();
            
            setTranscripts(prev => {
                const newTranscripts = [...prev];
                if (userText) newTranscripts.push({ id: `user-${Date.now()}`, text: userText, sender: 'user'});
                if (aiText) newTranscripts.push({ id: `ai-${Date.now()}`, text: aiText, sender: 'ai'});
                return newTranscripts;
            });

            currentInputTranscriptionRef.current = '';
            currentOutputTranscriptionRef.current = '';
        }
    }, []);

    const handleStart = async () => {
        try {
            setStatus('Requesting permission...');
            mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            setStatus('Connecting...');
            setIsActive(true);

            if (!inputAudioContextRef.current || inputAudioContextRef.current.state === 'closed') {
                inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            }
            if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
                outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }

            const sessionPromise = startLiveConversation({
                onopen: () => {
                    setStatus('Listening... Speak now!');
                    const inputCtx = inputAudioContextRef.current!;
                    mediaStreamSourceRef.current = inputCtx.createMediaStreamSource(mediaStreamRef.current!);
                    scriptProcessorRef.current = inputCtx.createScriptProcessor(4096, 1, 1);
                    
                    scriptProcessorRef.current.onaudioprocess = (audioEvent) => {
                        const inputData = audioEvent.inputBuffer.getChannelData(0);
                        const pcmBlob = createPcmBlob(inputData);
                        
                        // Critical: Use the promise to ensure session is ready
                        getLiveSession()?.then(session => {
                           session.sendRealtimeInput({ media: pcmBlob });
                        }).catch(e => console.error("Session not ready or failed", e));
                    };

                    mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
                    scriptProcessorRef.current.connect(inputCtx.destination);
                },
                onmessage: handleMessage,
                onerror: (e) => {
                    console.error('Live session error:', e);
                    setStatus(`Error: ${e.type}`);
                    handleStop();
                },
                onclose: (e) => {
                    setStatus('Connection closed.');
                    handleStop();
                },
            });

            await sessionPromise;

        } catch (err) {
            console.error(err);
            let errorMessage = 'Could not start session.';
            if (err instanceof Error) {
                if (err.name === 'NotFoundError' || err.message.includes('Requested device not found')) {
                    errorMessage = 'Microphone not found. Please ensure it is connected and enabled.';
                } else if (err.name === 'NotAllowedError') {
                    errorMessage = 'Microphone permission denied. Please grant permission in your browser settings.';
                } else {
                    errorMessage = err.message;
                }
            }
            setStatus(`Error: ${errorMessage}`);
            setIsActive(false);
        }
    };
    
    // Cleanup on component unmount
    useEffect(() => {
        return () => {
            handleStop();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="flex flex-col h-full items-center justify-center p-4 bg-black text-center">
            <h2 className="text-3xl font-bold mb-4 text-red-500">Live Conversation Mode</h2>
            <p className="text-gray-500 mb-8 max-w-md">Practice your language skills or debug code by talking directly to CodeLingo. Press the microphone to start and stop.</p>
            
            <div className="mb-8">
                <button 
                    onClick={isActive ? handleStop : handleStart} 
                    className="p-6 rounded-full bg-gray-900 border-2 border-red-900/50 shadow-lg hover:bg-gray-800 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black focus:ring-red-500"
                >
                    <MicIcon isListening={isActive} />
                </button>
            </div>

            <p className="text-xl font-medium text-gray-300 mb-6 h-8">
                Status: <span className="font-bold text-red-400">{status}</span>
            </p>

            <div className="w-full max-w-2xl h-64 bg-black rounded-lg p-4 overflow-y-auto border border-red-900/50 shadow-inner">
                {transcripts.length === 0 && <p className="text-gray-500">Transcript will appear here...</p>}
                {transcripts.map(t => (
                    <div key={t.id} className={`mb-2 text-left text-gray-200`}>
                        <span className="font-bold capitalize text-red-500">{t.sender}: </span>
                        <span>{t.text}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default LiveConversationView;