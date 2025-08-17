import { Request, Response } from 'express';
import { AskRequestSchema, SSEEvent } from '../types';
import { ServiceFactory } from '../services';

export class AskController {
  private serviceFactory: ServiceFactory;

  constructor(serviceFactory: ServiceFactory) {
    this.serviceFactory = serviceFactory;
  }

  async ask(req: Request, res: Response): Promise<void> {
    try {
      const validatedData = AskRequestSchema.parse(req.body);
      const { query, topK, maxTokens } = validatedData;

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
      });
      
      const embeddings = this.serviceFactory.getEmbeddings();
      console.log({embeddings});
      
      const queryVectors = await embeddings.embed([query]);
      const queryVector = queryVectors[0];

      const vectorStore = this.serviceFactory.getVectorStore();
      const citations = await vectorStore.search(queryVector, topK);

      const context = citations.map(citation => citation.text).join('\n\n');
      
      const prompt = `Context:\n${context}\n\nQuestion: ${query}\n\nAnswer:`;

      const llm = this.serviceFactory.getLLM();
      let fullResponse = '';

      for await (const token of llm.stream(prompt, { maxTokens })) {
        fullResponse += token;
        
        const tokenEvent: SSEEvent = {
          type: 'token',
          text: token
        };
        
        res.write(`data: ${JSON.stringify(tokenEvent)}\n\n`);
      }

      const finalEvent: SSEEvent = {
        type: 'final',
        citations: citations
      };
      
      res.write(`data: ${JSON.stringify(finalEvent)}\n\n`);
      res.end();

    } catch (error) {
      console.error('Ask error:', error);
      
      const errorEvent: SSEEvent = {
        type: 'final',
        citations: []
      };
      
      res.write(`data: ${JSON.stringify(errorEvent)}\n\n`);
      res.end();
    }
  }
}
