import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { LotteryUser } from './lottery-user.entity';

@Injectable()
export class LotteryUserRepository extends Repository<LotteryUser> {
  constructor(private dataSource: DataSource) {
    super(LotteryUser, dataSource.createEntityManager());
  }
}
