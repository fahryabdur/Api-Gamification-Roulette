import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrizeSchedule } from './prize-schedule.entity';
import { PrizeScheduleRepository } from './prize-schedule.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PrizeSchedule])],
  providers: [PrizeScheduleRepository],
  exports: [TypeOrmModule, PrizeScheduleRepository],
})
export class PrizeScheduleModule {}
