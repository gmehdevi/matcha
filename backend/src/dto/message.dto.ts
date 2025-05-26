import { Transform, Type } from "class-transformer";
import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  Min,
} from "class-validator";

const messages = ["notification", "chat_message", "system_message"];
type Message = (typeof messages)[number];

export class MessageQueryDto {
  @Transform(({ value }) => {
    const parsed = parseInt(value);
    return isNaN(parsed) || parsed < 1 ? 1 : parsed;
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    if (Array.isArray(value)) return value;
    return String(value)
      .split(",")
      .map((v) => v.trim());
  })
  @IsArray()
  @IsIn(messages, { each: true })
  kind?: Message[];

  @IsOptional()
  seen: boolean = false;

  // @IsOptional()
  // from: number; // TODO implement this filtering
}

export class MarkMessagesSeenDto {
  @IsArray()
  @ArrayNotEmpty()
  @Type(() => Number)
  @IsInt({ each: true })
  ids: number[];
}
