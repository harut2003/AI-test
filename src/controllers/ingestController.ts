import { Request, Response } from 'express';
import { IngestRequestSchema, IngestResponse, Document } from '../types';
import { createChunks, measureTime } from '../utils';
import { ServiceFactory } from '../services';

export class IngestController {
  private serviceFactory: ServiceFactory;

  constructor(serviceFactory: ServiceFactory) {
    this.serviceFactory = serviceFactory;
  }

  async ingest(req: Request, res: Response): Promise<void> {
    try {
      const validatedData = IngestRequestSchema.parse(req.body);
      const { documents } = validatedData;

      const { result: response, timeMs } = await measureTime(async () => {
        const chunks = createChunks(documents);
        
        const embeddings = this.serviceFactory.getEmbeddings();
        const vectors = await embeddings.embed(chunks.map(chunk => chunk.text));
        
        const chunksWithVectors = chunks.map((chunk, index) => ({
          ...chunk,
          vector: vectors[index]
        }));
        
        await this.serviceFactory.getVectorStore().addChunks(chunksWithVectors);
        
        return {
          documentsReceived: documents.length,
          chunksSaved: chunks.length,
          processingTimeMs: 0
        };
      });

      response.processingTimeMs = timeMs;

      res.status(200).json(response);
    } catch (error) {
      console.error('Ingest error:', error);
      
      if (error instanceof Error) {
        res.status(400).json({ 
          error: 'Invalid request data',
          details: error.message 
        });
      } else {
        res.status(500).json({ 
          error: 'Internal server error',
          details: 'Failed to process documents'
        });
      }
    }
  }
}
