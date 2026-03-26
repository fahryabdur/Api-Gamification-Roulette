import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { PrizeSchedule } from './prize-schedule.entity';

@Injectable()
export class PrizeScheduleRepository extends Repository<PrizeSchedule> {
  constructor(private dataSource: DataSource) {
    super(PrizeSchedule, dataSource.createEntityManager());
  }
}
