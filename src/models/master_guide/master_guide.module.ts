import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterGuide } from './master_guide.entity';
import { MasterGuideRepository } from './master_guide.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MasterGuide])],
  providers: [MasterGuideRepository],
  exports: [TypeOrmModule, MasterGuideRepository],
})
export class MasterGuideModule {}
