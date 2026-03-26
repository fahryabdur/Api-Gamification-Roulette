import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { LotteryGlobal } from './lottery-global.entity';

@Injectable()
export class LotteryGlobalRepository extends Repository<LotteryGlobal> {
  constructor(private dataSource: DataSource) {
    super(LotteryGlobal, dataSource.createEntityManager());
  }
}
