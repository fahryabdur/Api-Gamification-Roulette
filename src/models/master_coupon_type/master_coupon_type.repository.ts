import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MasterCouponType } from './master_coupon_type.entity';

@Injectable()
export class MasterCouponTypeRepository extends Repository<MasterCouponType> {
  constructor(private dataSource: DataSource) {
    super(MasterCouponType, dataSource.createEntityManager());
  }
}
