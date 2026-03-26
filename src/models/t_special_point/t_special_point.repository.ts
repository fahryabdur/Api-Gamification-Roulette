import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { TSpecialPoint } from './t_special_point.entity';

@Injectable()
export class TSpecialPointRepository extends Repository<TSpecialPoint> {
  constructor(private dataSource: DataSource) {
    super(TSpecialPoint, dataSource.createEntityManager());
  }
}
