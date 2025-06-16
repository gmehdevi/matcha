import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString } from "class-validator";

export class CreateAccountDto {
  @Transform(({ value }) => value?.toLowerCase())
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
  @Transform(({ value }) => value?.toLowerCase())
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class UpdeteAuthUserDto {
  @IsString()
  oldPassword: string;

  @IsString()
  @IsOptional()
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
  newPassword: string;
}

export class SendPasswordResetEmailDto {
  @IsString()
  email: string; 
}
