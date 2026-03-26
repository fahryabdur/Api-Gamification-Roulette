import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import * as express from 'express';
import * as winston from 'winston';
import * as expressWinston from 'express-winston';
import * as winstonRotate from 'winston-daily-rotate-file';
import transports from '@common/logging/transports.log';
import { AllExceptionsFilter } from '@common/filter/exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { BullAdapter } from '@bull-monitor/root/dist/bull-adapter';
import { Queue } from 'bull';
import { BullMonitorExpress } from '@bull-monitor/express';

winstonRotate;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const port = configService.get('app.PORT');
  const appName = configService.get('app.NAME_PROGRAM');

  let adapters: BullAdapter[] = [];

  let queues = ['send_mail', 'redeem'];
  for (let index = 0; index < queues.length; index++) {
    const queue = queues[index];
    const adapter = new BullAdapter(app.get<Queue>(`BullQueue_${queue}`));
    adapters.push(adapter);
  }

  const monitor = new BullMonitorExpress({
    queues: adapters,
    gqlIntrospection: true,
    metrics: {
      collectInterval: { hours: 1 },
      maxMetrics: 100,
    },
  });

  await monitor.init();
  app.use(`/admin/queues`, monitor.router);

  app.enableCors({
    allowedHeaders: '*',
    origin: '*',
    credentials: true,
  });
  app.use(helmet());
  app.use(express.json({ limit: '50mb' }));
  app.use(
    expressWinston.logger({
      format: winston.format.combine(
        winston.format.timestamp({
          format: 'DD-MM-YYYY HH:mm:ss',
        }),
        winston.format.json(),
      ),
      meta: true,
      responseWhitelist: [...expressWinston.responseWhitelist, 'body'],
      requestWhitelist: [
        'body',
        'query',
        'params',
        'method',
        'originalUrl',
        'headers.x-forwarded-for',
        'connection.remoteAddress',
      ],
      transports:
        process.env.NODE_ENV == 'development'
          ? [transports.console]
          : [transports.combine],
    }),
  );
  // swagger config
  // if (process.env.NODE_ENV === 'development') {
  const swaggerConfig = new DocumentBuilder()
    .addSecurity('auth', {
      name: 'authentication',
      type: 'apiKey',
      in: 'header',
    })
    .setTitle(`${appName} Validation API`)
    .setVersion('1.0')
    .addTag(`${appName}`)
    .setContact(appName, 'https://redboxdigital.id/', 'redbox@missiidea.com')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`api/docs`, app, document);
  // }

  const httpAdapterHost = app.get(HttpAdapterHost);
  app.useGlobalFilters(new AllExceptionsFilter(httpAdapterHost));
  await app.listen(port).then(() => {
    console.log('RUNNING ON PORT ', port);
  });
}
bootstrap();
