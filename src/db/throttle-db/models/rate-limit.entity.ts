import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type RateLimitDocument = RateLimit & Document;


@Schema({ collection: 'rate_limit' })
export class RateLimit {
  @Prop({ default: "" })
  ip: string;

  @Prop({ default: 0 })
  points: number;

  @Prop({ default: 0 })
  deleted_at: Date;

  @Prop({ default: null })
  createdAt: Date;

  @Prop({ default: null })
  updatedAt: Date;
}

export const RateLimitSchema = SchemaFactory.createForClass(RateLimit);
