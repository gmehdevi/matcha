import { IsEmail, IsOptional, IsString } from "class-validator";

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
