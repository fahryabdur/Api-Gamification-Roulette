import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TSpecialPoint } from './t_special_point.entity';
import { TSpecialPointRepository } from './t_special_point.repository';

@Module({
  imports: [TypeOrmModule.forFeature([TSpecialPoint])],
  providers: [TSpecialPointRepository],
  exports: [TypeOrmModule, TSpecialPointRepository],
})
export class TSpecialPointModule {}
