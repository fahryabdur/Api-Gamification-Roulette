import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrizeDetail } from './prize_detail.entity';
import { PrizeDetailRepository } from './prize_detail.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PrizeDetail])],
  providers: [PrizeDetailRepository],
  exports: [TypeOrmModule, PrizeDetailRepository],
})
export class PrizeDetailModule {}
