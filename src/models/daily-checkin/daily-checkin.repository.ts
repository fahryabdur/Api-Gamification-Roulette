import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { DailyCheckIn } from './daily-checkin.entity';

@Injectable()
export class DailyCheckInRepository extends Repository<DailyCheckIn> {
  constructor(private dataSource: DataSource) {
    super(DailyCheckIn, dataSource.createEntityManager());
  }
}
