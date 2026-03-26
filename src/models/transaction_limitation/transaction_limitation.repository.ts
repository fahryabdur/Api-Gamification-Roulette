import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { TransactionLimitation } from './transaction_limitation.entity';

@Injectable()
export class TransactionLimitationRepository extends Repository<TransactionLimitation> {
  constructor(private dataSource: DataSource) {
    super(TransactionLimitation, dataSource.createEntityManager());
  }
}
