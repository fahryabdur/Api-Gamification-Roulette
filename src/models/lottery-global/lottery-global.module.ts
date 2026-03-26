import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LotteryGlobal } from './lottery-global.entity';
import { LotteryGlobalRepository } from './lottery-global.repository';

@Module({
  imports: [TypeOrmModule.forFeature([LotteryGlobal])],
  providers: [LotteryGlobalRepository],
  exports: [TypeOrmModule, LotteryGlobalRepository],
})
export class LotteryGlobalModule {}
