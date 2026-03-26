import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrizeSubmitCategory } from './prize-submit-category.entity';
import { PrizeSubmitCategoryRepository } from './prize-submit-category.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PrizeSubmitCategory])],
  providers: [PrizeSubmitCategoryRepository],
  exports: [TypeOrmModule, PrizeSubmitCategoryRepository],
})
export class PrizeSubmitCategoryModule {}
