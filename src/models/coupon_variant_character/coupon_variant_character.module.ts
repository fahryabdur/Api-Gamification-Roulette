import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CouponVariantCharacter } from './coupon_variant_character.entity';
import { CouponVariantCharacterRepository } from './coupon_variant_character.repository';

@Module({
  imports: [TypeOrmModule.forFeature([CouponVariantCharacter])],
  providers: [CouponVariantCharacterRepository],
  exports: [TypeOrmModule, CouponVariantCharacterRepository],
})
export class CouponVariantCharacterModule {}
