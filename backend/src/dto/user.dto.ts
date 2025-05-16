export class CreateUserDto {
  email!: string;
  password!: string;
  firstName!: string;
  lastName!: string;
}

type Gender = "male" | "female" | "other";

export class UpdateUserDto {
  firstName?: string;
  lastName?: string;
  gender?: Gender;
  preference?: Gender;
  interests?: string[];
  profile?: string;
  pictures?: string[];
  location?: {x: number, y: number};
  birthday?: Date;
  bio?: string;
}

export class ChangePasswordDto {
  oldPassword!: string;
  newPassword!: string;
}

export class BlockDto {
  status?: string;
}
