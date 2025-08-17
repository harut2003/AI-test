import { Router } from 'express';
import { IngestController } from './controllers/ingestController';
import { AskController } from './controllers/askController';
import { HealthController } from './controllers/healthController';
import { ServiceFactory } from './services';

export function createRoutes(serviceFactory: ServiceFactory): Router {
  const router = Router();

  const ingestController = new IngestController(serviceFactory);
  const askController = new AskController(serviceFactory);
  const healthController = new HealthController(serviceFactory);

  router.get('/health', (req, res) => healthController.health(req, res));

  router.post('/ingest', (req, res) => ingestController.ingest(req, res));

  router.post('/ask', (req, res) => askController.ask(req, res));

  return router;
}
