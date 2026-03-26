import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MasterGuide } from './master_guide.entity';

@Injectable()
export class MasterGuideRepository extends Repository<MasterGuide> {
  constructor(private dataSource: DataSource) {
    super(MasterGuide, dataSource.createEntityManager());
  }
}
