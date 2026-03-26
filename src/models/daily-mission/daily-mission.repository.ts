import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { DailyMission } from './daily-mission.entity';

@Injectable()
export class DailyMissionRepository extends Repository<DailyMission> {
  constructor(private dataSource: DataSource) {
    super(DailyMission, dataSource.createEntityManager());
  }
}
