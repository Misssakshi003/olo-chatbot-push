export type UploadedFile =
  | {
      name: string;
      kind: 'pdf';
      extractedText: string;
    }
  | {
      name: string;
      kind: 'image';
      mediaType: string;
      data: string;
    };

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type ChatRequest = {
  messages: ChatMessage[];
  files: UploadedFile[];
};
