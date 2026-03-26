import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MasterSlider } from './master_slider.entity';

@Injectable()
export class MasterSliderRepository extends Repository<MasterSlider> {
  constructor(private dataSource: DataSource) {
    super(MasterSlider, dataSource.createEntityManager());
  }
}
