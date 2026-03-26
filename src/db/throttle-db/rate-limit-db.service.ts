import {Injectable, Inject} from '@nestjs/common';
import {ThrottleDBModel} from './interfaces/model.interface';
import {RateLimitModel} from './interfaces/model.rate_limit.interface';

@Injectable()
export class ThrottleDbService {
    constructor(
        @Inject("RATE_LIMIT_MODEL") private RateLimitModel: RateLimitModel,
    ) {}

    getThrottleDBModels(): ThrottleDBModel {
        return {
            RateLimit: this.RateLimitModel,
        }
    }
}
