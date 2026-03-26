import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { PrizeSubmitCategory } from './prize-submit-category.entity';

@Injectable()
export class PrizeSubmitCategoryRepository extends Repository<PrizeSubmitCategory> {
  constructor(private dataSource: DataSource) {
    super(PrizeSubmitCategory, dataSource.createEntityManager());
  }
}
