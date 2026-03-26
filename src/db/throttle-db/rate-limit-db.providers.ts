import { ThrottleDbConfigService } from '@common/config/throttler-db/config.service';
import { createConnection } from 'mongoose';

export const ThrottleDBProvider = [
  {
    provide: 'THROTTLE_DB_CONNECTION',
    inject: [ThrottleDbConfigService],
    useFactory: async (ThrottleDbConfigService: ThrottleDbConfigService) =>
      await createConnection(ThrottleDbConfigService.typeORMConfig, {
        directConnection: false,
      }),
  },
];
