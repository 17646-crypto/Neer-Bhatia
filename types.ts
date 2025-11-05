export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  sources?: GroundingSource[];
}

export interface GroundingSource {
    title: string;
    uri: string;
}

export enum View {
    TEXT_CHAT = 'TEXT_CHAT',
    LIVE_CONVERSATION = 'LIVE_CONVERSATION',
}

export interface Transcript {
    id: string;
    text: string;
    sender: 'user' | 'ai';
}

export enum DinoViewMode {
  GAME = 'GAME',
  CONSOLE = 'CONSOLE',
  PIXEL_GEN = 'PIXEL_GEN',
  FORUM = 'FORUM',
  FPS_GAME = 'FPS_GAME',
  WEB_BROWSER = 'WEB_BROWSER',
  SUBWAY_SURFERS = 'SUBWAY_SURFERS',
}