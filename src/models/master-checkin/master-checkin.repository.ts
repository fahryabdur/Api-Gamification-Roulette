import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MasterCheckIn } from './master-checkin.entity';

@Injectable()
export class MasterCheckInRepository extends Repository<MasterCheckIn> {
  constructor(private dataSource: DataSource) {
    super(MasterCheckIn, dataSource.createEntityManager());
  }
}
