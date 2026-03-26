import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrizeSubmit } from './prize-submit.entity';
import { PrizeSubmitRepository } from './prize-submit.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PrizeSubmit])],
  providers: [PrizeSubmitRepository],
  exports: [TypeOrmModule, PrizeSubmitRepository],
})
export class PrizeSubmitModule {}
