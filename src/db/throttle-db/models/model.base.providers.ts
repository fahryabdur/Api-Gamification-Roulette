import {Connection} from 'mongoose';
import {RateLimitSchema} from './rate-limit.entity';

export const baseModelProviders = [
    {
        provide: "RATE_LIMIT_MODEL",
        useFactory: (connection: Connection) => {
            return {
                RateLimit: connection.model("RateLimit", RateLimitSchema),
            };
        },
        inject: ["THROTTLE_DB_CONNECTION"],
    }
]