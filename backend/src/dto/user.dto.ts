import { PartialType } from "@nestjs/mapped-types";
import { Type, Transform } from "class-transformer";
import {
  IsString,
  IsOptional,
  IsIn,
  IsArray,
  IsDateString,
  IsObject,
  IsNumber,
  Min,
  Max,
} from "class-validator";

const blocked = ["blocked", "reported"] as const;
type Blocked = (typeof blocked)[number];

export class BlockDto {
  @IsOptional()
  @IsIn(blocked)
  status?: Blocked;
}

const relation = ["viewed", "liked", "unliked"] as const;
type Relation = (typeof relation)[number];

export class RelationDto {
  @IsOptional()
  @IsIn(relation)
  status?: Relation;
}

const gender = ["male", "female", "other"] as const;
type Gender = (typeof gender)[number];

class CreateUserDto {
  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsIn(gender)
  gender: Gender;

  @IsIn(gender)
  preference: Gender;

  @IsArray()
  @IsString({ each: true })
  interests: string[];

  @IsString()
  profile: string;

  @IsArray()
  @IsString({ each: true })
  pictures: string[];

  @IsObject()
  location: { x: number; y: number };

  @IsDateString()
  birthday: Date;

  @IsString()
  bio: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {}

const relationBetween = [
  "viewed",
  "liked",
  "unliked",
  "unseen",
  "undecided",
] as const;
type RelationBetween = (typeof relationBetween)[number];

const sortBy = [
  "fame",
  "matchScore",
  "distance",
  "age",
  "numTagsMatched",
] as const;
type SortBy = (typeof sortBy)[number];

const order = ["asc", "desc"] as const;
type Order = (typeof order)[number];

export class UserQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(18)
  @Max(99)
  minAge?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(18)
  @Max(99)
  maxAge?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.0)
  @Max(1.0)
  minFame?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1.0)
  maxFame?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  distance?: number;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.split(",") : value,
  )
  @IsArray()
  @IsString({ each: true })
  interests?: string[];

  @Transform(({ value }) => {
    const parsed = parseInt(value);
    return isNaN(parsed) || parsed < 1 ? 1 : parsed;
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(1000)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(100)
  limit: number = 10;

  @IsOptional()
  @IsIn(gender)
  genderPref?: Gender;

  @IsOptional()
  @IsIn(gender)
  genderIdent?: Gender;

  @IsOptional()
  @IsIn(relationBetween)
  relationByMe?: RelationBetween;

  @IsOptional()
  @IsIn(relationBetween)
  relationToMe?: RelationBetween;

  @IsOptional()
  @IsIn(sortBy)
  sortBy?: SortBy;

  @IsOptional()
  @IsIn(order)
  order?: Order;
}
