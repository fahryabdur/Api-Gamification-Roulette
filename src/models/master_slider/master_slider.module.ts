import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterSlider } from './master_slider.entity';
import { MasterSliderRepository } from './master_slider.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MasterSlider])],
  providers: [MasterSliderRepository],
  exports: [TypeOrmModule, MasterSliderRepository],
})
export class MasterSliderModule {}
