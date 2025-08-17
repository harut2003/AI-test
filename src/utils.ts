import { Document, Chunk } from './types';

export function normalize(v: number[]): number[] {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map(x => x / n);
}

export function cosine(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function chunkText(text: string, maxTokens: number = 500, overlap: number = 100): string[] {
  const words = text.split(/\s+/).filter(word => word.length > 0);
  const chunks: string[] = [];
  
  if (words.length <= maxTokens) {
    return [text];
  }
  
  let start = 0;
  while (start < words.length) {
    const end = Math.min(start + maxTokens, words.length);
    const chunk = words.slice(start, end).join(' ');
    chunks.push(chunk);
    
    if (end >= words.length) break;
    start = end - overlap;
  }
  
  return chunks;
}

export function createChunks(documents: Document[]): Chunk[] {
  const chunks: Chunk[] = [];
  
  for (const doc of documents) {
    const textChunks = chunkText(doc.text);
    
    for (let i = 0; i < textChunks.length; i++) {
      const chunk: Chunk = {
        id: `${doc.id}#chunk${i}`,
        text: textChunks[i],
        metadata: doc.metadata,
        vector: []
      };
      chunks.push(chunk);
    }
  }
  
  return chunks;
}

export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function measureTime<T>(fn: () => T | Promise<T>): Promise<{ result: T; timeMs: number }> {
  const start = Date.now();
  return Promise.resolve(fn()).then(result => ({
    result,
    timeMs: Date.now() - start
  }));
}
