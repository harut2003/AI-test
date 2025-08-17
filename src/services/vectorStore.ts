import fs from 'fs/promises';
import path from 'path';
import { VectorStore, Chunk, Citation } from '../types';
import { cosine } from '../utils';

export class LocalVectorStore {
  private filePath: string;
  private data: VectorStore;

  constructor(filePath: string = 'data/vectors.json') {
    this.filePath = filePath;
    this.data = { chunks: [] };
  }

  async initialize(): Promise<void> {
    try {
      const dir = path.dirname(this.filePath);
      await fs.mkdir(dir, { recursive: true });
      
      try {
        const fileContent = await fs.readFile(this.filePath, 'utf-8');
        this.data = JSON.parse(fileContent);
      } catch (error) {
        this.data = { chunks: [] };
        await this.save();
      }
    } catch (error) {
      console.error('Failed to initialize vector store:', error);
      throw new Error('Failed to initialize vector store');
    }
  }

  async save(): Promise<void> {
    try {
      await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error('Failed to save vector store:', error);
      throw new Error('Failed to save vector store');
    }
  }

  async addChunks(chunks: Chunk[]): Promise<void> {
    const existingIds = new Set(chunks.map(chunk => chunk.id));
    this.data.chunks = this.data.chunks.filter(chunk => !existingIds.has(chunk.id));
    
    this.data.chunks.push(...chunks);
    
    await this.save();
  }

  async search(queryVector: number[], topK: number = 5): Promise<Citation[]> {
    if (this.data.chunks.length === 0) {
      return [];
    }

    const similarities = this.data.chunks.map(chunk => ({
      chunk,
      similarity: cosine(queryVector, chunk.vector)
    }));

    const topResults = similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    return topResults.map(({ chunk, similarity }) => ({
      id: chunk.id,
      score: similarity,
      text: chunk.text
    }));
  }

  getVectorCount(): number {
    return this.data.chunks.length;
  }

  async clear(): Promise<void> {
    this.data.chunks = [];
    await this.save();
  }
}
