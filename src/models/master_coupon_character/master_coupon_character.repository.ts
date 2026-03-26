import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MasterCouponCharacter } from './master_coupon_character.entity';

@Injectable()
export class MasterCouponCharacterRepository extends Repository<MasterCouponCharacter> {
  constructor(private dataSource: DataSource) {
    super(MasterCouponCharacter, dataSource.createEntityManager());
  }
}
