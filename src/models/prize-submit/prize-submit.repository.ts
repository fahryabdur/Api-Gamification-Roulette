import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { PrizeSubmit } from './prize-submit.entity';

@Injectable()
export class PrizeSubmitRepository extends Repository<PrizeSubmit> {
  constructor(private dataSource: DataSource) {
    super(PrizeSubmit, dataSource.createEntityManager());
  }
}
