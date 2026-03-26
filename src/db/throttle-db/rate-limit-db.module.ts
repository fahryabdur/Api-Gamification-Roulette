import { Module } from '@nestjs/common';
import { ThrottleDbService } from './rate-limit-db.service';
import { baseModelProviders } from './models/model.base.providers';
import { ThrottleDBProvider } from './rate-limit-db.providers';
import { ThrottleDbConfigModule } from '@common/config/throttler-db/config.module';
import { ThrottleDbConfigService } from '@common/config/throttler-db/config.service';

@Module({
  imports: [ThrottleDbConfigModule],
  providers: [
    ThrottleDbService,
    ThrottleDbConfigService,
    ...baseModelProviders,
    ...ThrottleDBProvider,
  ],
  exports: [ThrottleDbService, ...baseModelProviders, ...ThrottleDBProvider],
})
export class ThrottleDbModule {}
