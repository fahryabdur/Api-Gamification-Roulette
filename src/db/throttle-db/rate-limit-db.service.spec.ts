import {Test, TestingModule} from '@nestjs/testing';
import {ThrottleDbService} from './rate-limit-db.service';

describe('ThrottleDbService', () => {
  let service: ThrottleDbService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ThrottleDbService],
    }).compile();

    service = module.get<ThrottleDbService>(ThrottleDbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
