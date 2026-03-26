import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterCheckIn } from './master-checkin.entity';
import { MasterCheckInRepository } from './master-checkin.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MasterCheckIn])],
  providers: [MasterCheckInRepository],
  exports: [TypeOrmModule, MasterCheckInRepository],
})
export class MasterCheckInModule {}
