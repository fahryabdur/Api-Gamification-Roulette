import { Module } from '@nestjs/common';
import { BlackListModule } from 'src/models/black_list/black_list.module';
import { UsersModule } from 'src/models/user/user.module';
import { RateLimiterService } from './rate-limiter.service';
@Module({
  providers: [RateLimiterService],
  exports: [RateLimiterService],
  imports: [UsersModule, BlackListModule],
})
export class RateLimiterModule {}
