import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MasterCouponVariant } from './master_coupon_variant.entity';

@Injectable()
export class MasterCouponVariantRepository extends Repository<MasterCouponVariant> {
  constructor(private dataSource: DataSource) {
    super(MasterCouponVariant, dataSource.createEntityManager());
  }
}
