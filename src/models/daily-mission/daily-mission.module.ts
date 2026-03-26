import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyMission } from './daily-mission.entity';
import { DailyMissionRepository } from './daily-mission.repository';

@Module({
  imports: [TypeOrmModule.forFeature([DailyMission])],
  providers: [DailyMissionRepository],
  exports: [TypeOrmModule, DailyMissionRepository],
})
export class DailyMissionModule {}
