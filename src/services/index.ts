import { Embeddings, LLM } from '../types';
import { LocalEmbeddings, MockEmbeddings } from './embeddings';
import { MockLLM, OpenAILLM } from './llm';
import { LocalVectorStore } from './vectorStore';

export class ServiceFactory {
  public embeddings: Embeddings;
  public llm: LLM;
  private vectorStore: LocalVectorStore;

  constructor() {
    this.embeddings = this.createEmbeddings();
    this.llm = this.createLLM();
    this.vectorStore = new LocalVectorStore();
  }

  private createEmbeddings(): Embeddings {
    try {
      return new LocalEmbeddings();
    } catch (error) {
      console.warn('Using mock embeddings due to initialization error:', error);
      return new MockEmbeddings();
    }
  }

  private createLLM(): LLM {
    const openaiKey = process.env.OPENAI_API_KEY;
    
    if (openaiKey) {
      console.log('Using OpenAI LLM');
      return new OpenAILLM(openaiKey);
    } else {
      console.log('Using mock LLM (no OpenAI API key provided)');
      return new MockLLM();
    }
  }

  async initialize(): Promise<void> {
    await this.vectorStore.initialize();
    
    if (this.embeddings instanceof LocalEmbeddings) {
      await this.embeddings.initialize();
    }
  }

  getEmbeddings(): Embeddings {
    return this.embeddings;
  }

  getLLM(): LLM {
    return this.llm;
  }

  getVectorStore(): LocalVectorStore {
    return this.vectorStore;
  }

  getModelInfo() {
    return {
      embeddingModel: this.embeddings instanceof LocalEmbeddings ? 'all-MiniLM-L6-v2' : 'mock',
      llmModel: this.llm instanceof OpenAILLM ? 'gpt-3.5-turbo' : 'mock'
    };
  }
}
