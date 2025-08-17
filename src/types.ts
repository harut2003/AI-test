import { z } from 'zod';

export interface Embeddings {
  embed(texts: string[]): Promise<number[][]>;
}

export interface LLM {
  stream(prompt: string, opts?: { maxTokens?: number }): AsyncIterable<string>;
}

export interface Document {
  id: string;
  text: string;
  metadata?: Record<string, unknown>;
}

export interface Chunk {
  id: string;
  text: string;
  metadata?: Record<string, unknown>;
  vector: number[];
}

export interface VectorStore {
  chunks: Chunk[];
}

export const IngestRequestSchema = z.object({
  documents: z.array(z.object({
    id: z.string(),
    text: z.string().min(1, "Text cannot be empty"),
    metadata: z.record(z.unknown()).optional()
  }))
});

export const AskRequestSchema = z.object({
  query: z.string(),
  topK: z.number().min(1).max(50).default(5),
  maxTokens: z.number().min(1).max(1000).default(200)
});

export const HealthResponseSchema = z.object({
  status: z.string(),
  vectorCount: z.number(),
  modelInfo: z.object({
    embeddingModel: z.string(),
    llmModel: z.string()
  })
});

export interface IngestResponse {
  documentsReceived: number;
  chunksSaved: number;
  processingTimeMs: number;
}

export interface Citation {
  id: string;
  score: number;
  text: string;
}

export interface AskResponse {
  citations: Citation[];
}

export interface SSEEvent {
  type: 'token' | 'final';
  text?: string;
  citations?: Citation[];
}
