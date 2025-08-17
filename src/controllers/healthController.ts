import { Request, Response } from 'express';
import { ServiceFactory } from '../services';

export class HealthController {
  private serviceFactory: ServiceFactory;

  constructor(serviceFactory: ServiceFactory) {
    this.serviceFactory = serviceFactory;
  }

  async health(req: Request, res: Response): Promise<void> {
    try {
      const vectorStore = this.serviceFactory.getVectorStore();
      const modelInfo = this.serviceFactory.getModelInfo();

      const response = {
        status: 'ok',
        vectorCount: vectorStore.getVectorCount(),
        modelInfo
      };

      res.status(200).json(response);
    } catch (error) {
      console.error('Health check error:', error);
      res.status(500).json({
        status: 'error',
        error: 'Health check failed'
      });
    }
  }
}
