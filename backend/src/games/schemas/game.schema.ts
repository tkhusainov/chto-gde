import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { baseSchemaOptions } from '../../common/schema-options';

export type GameDocument = HydratedDocument<Game>;

@Schema(baseSchemaOptions)
export class Game {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  userId?: Types.ObjectId;

  @Prop({ required: true, unique: true, length: 4 })
  code: string;

  @Prop({ required: true, length: 4 })
  pin: string;

  @Prop({ default: 0 })
  playCount: number;

  @Prop()
  lastPlayedAt?: Date;
}

export const GameSchema = SchemaFactory.createForClass(Game);
