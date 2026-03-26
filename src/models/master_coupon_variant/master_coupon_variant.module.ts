import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterCouponVariant } from './master_coupon_variant.entity';
import { MasterCouponVariantRepository } from './master_coupon_variant.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MasterCouponVariant])],
  providers: [MasterCouponVariantRepository],
  exports: [TypeOrmModule, MasterCouponVariantRepository],
})
export class MasterCouponVariantModule {}
