import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MasterDailyMission } from './master-daily-mission.entity';

@Injectable()
export class MasterDailyMissionRepository extends Repository<MasterDailyMission> {
  constructor(private dataSource: DataSource) {
    super(MasterDailyMission, dataSource.createEntityManager());
  }
}
