import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { PrizeDetail } from './prize_detail.entity';

@Injectable()
export class PrizeDetailRepository extends Repository<PrizeDetail> {
  constructor(private dataSource: DataSource) {
    super(PrizeDetail, dataSource.createEntityManager());
  }
}
