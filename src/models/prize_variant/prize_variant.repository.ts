import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { PrizeVariant } from './prize_variant.entity';

@Injectable()
export class PrizeVariantRepository extends Repository<PrizeVariant> {
  constructor(private dataSource: DataSource) {
    super(PrizeVariant, dataSource.createEntityManager());
  }
}
