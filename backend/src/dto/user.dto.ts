import { PartialType } from "@nestjs/mapped-types";
import { Type, Transform } from "class-transformer";
import {
  IsString,
  IsEmail,
  IsOptional,
  IsIn,
  IsArray,
  IsDateString,
  IsObject,
  IsNumber,
  Min,
  Max,
  IsNotEmpty,
} from "class-validator";

export class CreateAccountDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

type Gender = "male" | "female" | "other";

class CreateUserDto {
  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsIn(["male", "female", "other"])
  gender: Gender;

  @IsIn(["male", "female", "other"])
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

export class ChangePasswordDto {
  @IsString()
  oldPassword: string;

  @IsString()
  newPassword: string;
}

export class BlockDto {
  @IsOptional()
  @IsIn(["block", "report"])
  status?: string;
}

type Relation = "viewed" | "liked" | "unliked";

export class RelationDto {
  @IsOptional()
  @IsIn(["viewed", "liked", "unliked"])
  status?: Relation;
}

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
  @Transform(({ value }) => parseFloat(value) * 0.62137119) // km -> miles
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
  page: number = 1;
}
