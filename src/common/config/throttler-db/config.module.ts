import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as Joi from 'joi';
import { ThrottleDbConfigService } from './config.service';
import configuration from './index';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath:
        process.env.NODE_ENV === 'development'
          ? `.env.${process.env.NODE_ENV}`
          : '.env',
      load: [configuration],
      validationSchema: Joi.object({
        URI: Joi.string(),
      }),
    }),
  ],
  providers: [ConfigService, ThrottleDbConfigService],
  exports: [ConfigService, ThrottleDbConfigService],
})
export class ThrottleDbConfigModule {}
