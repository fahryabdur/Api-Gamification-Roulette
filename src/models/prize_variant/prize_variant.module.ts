import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrizeVariant } from './prize_variant.entity';
import { PrizeVariantRepository } from './prize_variant.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PrizeVariant])],
  providers: [PrizeVariantRepository],
  exports: [TypeOrmModule, PrizeVariantRepository],
})
export class PrizeVariantModule {}
