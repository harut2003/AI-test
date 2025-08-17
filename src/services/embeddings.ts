import { Embeddings } from '../types';
import { normalize } from '../utils';

export class LocalEmbeddings implements Embeddings {
  private pipeline: any;
  private isInitialized = false;

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const { pipeline } = await import('@xenova/transformers');
      this.pipeline = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      this.isInitialized = true;
      console.log('Embeddings model initialized successfully');
    } catch (error) {
      console.error('Failed to initialize embeddings model:', error);
      throw new Error('Failed to initialize embeddings model');
    }
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const embeddings: number[][] = [];
      
      for (const text of texts) {
        const result = await this.pipeline(text, { pooling: 'mean', normalize: false });
        const embedding = Array.from(result.data) as number[];
        const normalized = normalize(embedding);
        embeddings.push(normalized);
      }
      
      return embeddings;
    } catch (error) {
      console.error('Error generating embeddings:', error);
      throw new Error('Failed to generate embeddings');
    }
  }
}

export class MockEmbeddings implements Embeddings {
  async embed(texts: string[]): Promise<number[][]> {
    return texts.map(() => {
      const vector = Array.from({ length: 384 }, () => Math.random() - 0.5);
      return normalize(vector);
    });
  }
}
