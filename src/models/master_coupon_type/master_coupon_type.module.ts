import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterCouponType } from './master_coupon_type.entity';
import { MasterCouponTypeRepository } from './master_coupon_type.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MasterCouponType])],
  providers: [MasterCouponTypeRepository],
  exports: [TypeOrmModule, MasterCouponTypeRepository],
})
export class MasterCouponTypeModule {}
