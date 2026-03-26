import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MSpecialPoint } from './m_special_point.entity';

@Injectable()
export class MSpecialPointRepository extends Repository<MSpecialPoint> {
  constructor(private dataSource: DataSource) {
    super(MSpecialPoint, dataSource.createEntityManager());
  }
}
