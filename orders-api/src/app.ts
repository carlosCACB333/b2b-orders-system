import 'reflect-metadata';

import { Routes } from '@/interfaces/routes.interface';
import { CorrelationIdMiddleware } from '@/middlewares/correlation.middleware';
import { ErrorMiddleware } from '@/middlewares/error.middleware';
import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import { config } from './config';
import { logger, stream } from './utils/logger';

export class App {
  public app: express.Application = express();
  public env: string = config.nodeEnv;
  public port: string | number = config.port;

  constructor(routes: Routes[]) {
    this.initializeMiddlewares();
    this.initializeRoutes(routes);
    this.initializeErrorHandling();
  }

  public listen() {
    this.app.listen(this.port, () => {
      logger.info(`=================================`);
      logger.info(`======= ENV: ${this.env} =======`);
      logger.info(`🚀 App listening on the port ${this.port}`);
      logger.info(`=================================`);
    });
  }

  public getServer() {
    return this.app;
  }

  private initializeMiddlewares() {
    this.app.use(CorrelationIdMiddleware);

    morgan.token('correlation-id', (req: express.Request) => {
      return req.correlationId || '-';
    });

    this.app.use(morgan(config.logFormat, { stream }));
    this.app.use(cors({ origin: config.origin }));
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  private initializeRoutes(routes: Routes[]) {
    routes.forEach((route) => {
      this.app.use('/api/v1', route.router);
    });

    this.app.use('/health', (_req, res) => {
      res.status(200).send('OK');
    });
  }

  private initializeErrorHandling() {
    this.app.use(ErrorMiddleware);
  }
}
