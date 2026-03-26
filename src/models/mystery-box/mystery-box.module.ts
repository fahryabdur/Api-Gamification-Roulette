import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MysteryBox } from './mystery-box.entity';
import { MysteryBoxRepository } from './mystery-box.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MysteryBox])],
  providers: [MysteryBoxRepository],
  exports: [TypeOrmModule, MysteryBoxRepository],
})
export class MysteryBoxModule {}
