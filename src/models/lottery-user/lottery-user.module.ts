import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LotteryUser } from './lottery-user.entity';
import { LotteryUserRepository } from './lottery-user.repository';

@Module({
  imports: [TypeOrmModule.forFeature([LotteryUser])],
  providers: [LotteryUserRepository],
  exports: [TypeOrmModule, LotteryUserRepository],
})
export class LotteryUserModule {}
