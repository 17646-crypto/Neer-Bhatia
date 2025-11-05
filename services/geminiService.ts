
// FIX: `LiveSession` is not an exported type from '@google/genai' and has been removed from the import.
import { GoogleGenAI, GenerateContentResponse, Chat, LiveServerMessage, Modality } from "@google/genai";
import { MODELS, SYSTEM_INSTRUCTION } from '../constants';

let ai: GoogleGenAI;
let chat: Chat | null = null;
// FIX: The `model` property on `Chat` is private. This state is used to track if the chat needs to be re-created.
let chatIsThinking: boolean | null = null;
// FIX: `LiveSession` is not an exported type. The promise now resolves to `any`.
let liveSessionPromise: Promise<any> | null = null;

const getAi = () => {
    if (!ai) {
        if (!process.env.API_KEY) {
            throw new Error("API_KEY environment variable not set");
        }
        ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
    return ai;
}

// FIX: `chat.model` is private and cannot be accessed.
// The logic is updated to cache the chat session based on the `isThinking` state,
// which determines the model being used. The unused `useSearch` parameter was also removed.
const getChat = (isThinking: boolean) => {
    const modelName = isThinking ? MODELS.pro : MODELS.flash;
    if (chat && chatIsThinking === isThinking) {
        return chat;
    }

    const ai = getAi();
    chat = ai.chats.create({
        model: modelName,
        config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            ...(isThinking && { thinkingConfig: { thinkingBudget: 32768 } }),
        },
    });
    chatIsThinking = isThinking;
    return chat;
};

export const generateTextResponse = async (
    prompt: string,
    isThinking: boolean,
    useSearch: boolean,
    isLowLatency: boolean
): Promise<GenerateContentResponse> => {
    const ai = getAi();
    if (isLowLatency) {
        // For low-latency mode, use a direct call without chat history
        return ai.models.generateContent({
            model: MODELS.flashLite,
            contents: { parts: [{ text: prompt }] },
            config: { systemInstruction: SYSTEM_INSTRUCTION },
        });
    }

    if (useSearch) {
        // Search grounding does not support chat history, make a direct call
        return ai.models.generateContent({
            model: MODELS.flash,
            contents: { parts: [{ text: prompt }] },
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                tools: [{ googleSearch: {} }]
            },
        });
    }

    const currentChat = getChat(isThinking);
    return await currentChat.sendMessage({ message: prompt });
};

export const textToSpeech = async (text: string): Promise<string> => {
    const ai = getAi();
    const response = await ai.models.generateContent({
        model: MODELS.tts,
        contents: [{ parts: [{ text }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("No audio data received from TTS API");
    }
    return base64Audio;
};

export const generateImage = async (prompt: string): Promise<string> => {
    const ai = getAi();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }
    throw new Error("No image data found in response");
};


export const startLiveConversation = (callbacks: {
    onmessage: (message: LiveServerMessage) => void;
    onerror: (e: ErrorEvent) => void;
    onclose: (e: CloseEvent) => void;
    onopen: () => void;
// FIX: `LiveSession` is not an exported type. Return type changed to `Promise<any>`.
}): Promise<any> => {
    const ai = getAi();
    liveSessionPromise = ai.live.connect({
        model: MODELS.live,
        callbacks,
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: `You are 'CodeLingo', an AI tutor. In this spoken conversation, your ONLY purpose is to teach programming (HTML, Python, JS, CSS) and languages (English, Hindi, German, French, Japanese, Russian). Your responses must be crisp, short, and very clear for a beginner. Be supportive and encouraging. Strictly refuse any off-topic requests.`
        },
    });
    return liveSessionPromise;
};

// FIX: `LiveSession` is not an exported type. Return type changed to `Promise<any> | null`.
export const getLiveSession = (): Promise<any> | null => liveSessionPromise;

export const closeLiveSession = async (): Promise<void> => {
    if (liveSessionPromise) {
        try {
            const session = await liveSessionPromise;
            session.close();
        } catch (error) {
            console.error("Error closing live session:", error);
        } finally {
            liveSessionPromise = null;
        }
    }
};