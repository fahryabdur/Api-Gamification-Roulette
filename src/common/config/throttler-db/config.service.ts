import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { join } from 'path';

@Injectable()
export class ThrottleDbConfigService {
  constructor(private configService: ConfigService) {}
  get typeORMConfig(): string {
    return this.configService.get<string>('throttleDB.URI');
  }
}
