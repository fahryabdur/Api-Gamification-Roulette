import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { CouponVariantCharacter } from './coupon_variant_character.entity';

@Injectable()
export class CouponVariantCharacterRepository extends Repository<CouponVariantCharacter> {
  constructor(private dataSource: DataSource) {
    super(CouponVariantCharacter, dataSource.createEntityManager());
  }
}
