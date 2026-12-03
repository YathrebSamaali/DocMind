export type PageKey = 'app' | 'FAQ' | 'Feedback';

export interface UploadedDoc {
  id: string;
  name: string;
  size: number;
  chunkCount: number;
}

export interface ChatMessagePair {
  user: string;
  assistant: string;
}
