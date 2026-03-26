import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MSpecialPoint } from './m_special_point.entity';
import { MSpecialPointRepository } from './m_special_point.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MSpecialPoint])],
  providers: [MSpecialPointRepository],
  exports: [TypeOrmModule, MSpecialPointRepository],
})
export class MSpecialPointModule {}
