import { Model } from 'mongoose';
import { RateLimit } from '../models/rate-limit.entity';

export interface RateLimitModel {
  RateLimit: Model<RateLimit>;
}
