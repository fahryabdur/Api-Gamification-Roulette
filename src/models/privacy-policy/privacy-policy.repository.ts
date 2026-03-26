import { Injectable } from '@nestjs/common';
import { Repository, DataSource } from 'typeorm';
import { PrivacyPolicy } from './privacy-policy.entity';

@Injectable()
export class PrivacyPolicyRepository extends Repository<PrivacyPolicy> {
  constructor(private dataSource: DataSource) {
    super(PrivacyPolicy, dataSource.createEntityManager());
  }
}
