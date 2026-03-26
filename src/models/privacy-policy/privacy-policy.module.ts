import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrivacyPolicy } from './privacy-policy.entity';
import { PrivacyPolicyRepository } from './privacy-policy.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PrivacyPolicy])],
  providers: [PrivacyPolicyRepository],
  exports: [TypeOrmModule, PrivacyPolicyRepository],
})
export class PrivacyPolicyModule {}
