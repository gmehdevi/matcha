import { Transform } from "class-transformer";
import {
  IsEmail,
  IsOptional,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from "class-validator";

const PASSWORD_REGEX =
  /((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;
const PASSWORD_MESSAGE =
  "Password must have upper, lower, number/special char and be 8-20 chars long";

export class CreateAccountDto {
  @Transform(({ value }) => value?.toLowerCase())
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(20)
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  password: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;
}

export class LoginDto {
  @Transform(({ value }) => value?.toLowerCase())
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class UpdeteAuthUserDto {
  @IsString()
  oldPassword: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(20)
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  newPassword?: string;

  @IsEmail()
  @IsOptional()
  newEmail?: string;
}

export class VerifyDto {
  @IsString()
  code: string;
}

export class ForgotPasswordDto {
  @IsString()
  code: string;

  @IsString()
  @MinLength(8)
  @MaxLength(20)
  @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  newPassword: string;
}

export class SendPasswordResetEmailDto {
  @Transform(({ value }) => value?.toLowerCase())
  @IsEmail()
  email: string;
}
