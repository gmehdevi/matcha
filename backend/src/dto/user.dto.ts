export class CreateUserDto {
  email!: string;
  password!: string;
  firstName!: string;
  lastName!: string;
}

export class UpdateUserDto {
  firstName?: string;
  lastName?: string;
  gender?: string;
  preference?: string;
  interests?: string[];
  profile?: string;
  pictures?: string[];
  lastConnect?: string;
  location?: string;
  birthday?: Date;
}

export class ChangePasswordDto {
  oldPassword!: string;
  newPassword!: string;
}

export class BlockDto {
  status?: string;
}
