import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterCouponCharacter } from './master_coupon_character.entity';
import { MasterCouponCharacterRepository } from './master_coupon_character.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MasterCouponCharacter])],
  providers: [MasterCouponCharacterRepository],
  exports: [TypeOrmModule, MasterCouponCharacterRepository],
})
export class MasterCouponCharacterModule {}
