import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionLimitation } from './transaction_limitation.entity';
import { TransactionLimitationRepository } from './transaction_limitation.repository';

@Module({
  imports: [TypeOrmModule.forFeature([TransactionLimitation])],
  providers: [TransactionLimitationRepository],
  exports: [TypeOrmModule, TransactionLimitationRepository],
})
export class TransactionLimitationModule {}
