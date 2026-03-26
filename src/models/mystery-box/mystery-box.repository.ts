import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { MysteryBox } from './mystery-box.entity';

@Injectable()
export class MysteryBoxRepository extends Repository<MysteryBox> {
  constructor(private dataSource: DataSource) {
    super(MysteryBox, dataSource.createEntityManager());
  }
}
