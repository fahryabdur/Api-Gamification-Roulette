import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterDailyMission } from './master-daily-mission.entity';
import { MasterDailyMissionRepository } from './master-daily-mission.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MasterDailyMission])],
  providers: [MasterDailyMissionRepository],
  exports: [TypeOrmModule, MasterDailyMissionRepository],
})
export class MasterDailyMissionModule {}
