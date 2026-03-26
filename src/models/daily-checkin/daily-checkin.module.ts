import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyCheckIn } from './daily-checkin.entity';
import { DailyCheckInRepository } from './daily-checkin.repository';

@Module({
  imports: [TypeOrmModule.forFeature([DailyCheckIn])],
  providers: [DailyCheckInRepository],
  exports: [TypeOrmModule, DailyCheckInRepository],
})
export class DailyCheckInModule {}
