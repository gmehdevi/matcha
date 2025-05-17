import { CreateAccountDto } from "../src/dto/auth.dto";
import { UpdateUserDto } from "../src/dto/user.dto";

export const users = {
  a: {
    auth: {
      email: "alice@interaction.com",
      firstName: "Alice",
      lastName: "Alcove",
      password: "123",
    } as CreateAccountDto,

    update: {
      gender: "female",
      preference: "male",
      birthday: new Date(1980, 1, 1),
      interests: ["Apples", "Bannanas", "InteractionTesting"],
    } as UpdateUserDto,
  },

  b: {
    auth: {
      email: "bobby@interaction.com",
      firstName: "Bobby",
      lastName: "Bold",
      password: "123",
    } as CreateAccountDto,

    update: {
      gender: "male",
      preference: "female",
      birthday: new Date(1985, 1, 1),
      interests: ["Bannanas", "Clementines", "InteractionTesting"],
    } as UpdateUserDto,
  },

  c: {
    auth: {
      email: "Clyve@interaction.com",
      firstName: "Clyve",
      lastName: "Clever",
      password: "123",
    } as CreateAccountDto,

    update: {
      gender: "male",
      preference: "other",
      birthday: new Date(1990, 1, 1),
      interests: ["Clementines", "Durian", "InteractionTesting"],
    } as UpdateUserDto,
  },

  d: {
    auth: {
      email: "Dianna@interaction.com",
      firstName: "Dianna",
      lastName: "Dinosaur",
      password: "123",
    } as CreateAccountDto,

    update: {
      gender: "other",
      preference: "other",
      birthday: new Date(1995, 1, 1),
      interests: ["Durian", "Apples", "InteractionTesting"],
    } as UpdateUserDto,
  },

  e: {
    auth: {
      email: "Ethan@interaction.com",
      firstName: "Ethan",
      lastName: "Ethanol",
      password: "123",
    } as CreateAccountDto,

    update: {
      gender: "male",
      preference: "female",
      birthday: new Date(2000, 1, 1),
      interests: ["Elderberry ", "Fig", "InteractionTesting"],
    } as UpdateUserDto,
  },

  f: {
    auth: {
      email: "Fanny@interaction.com",
      firstName: "Fanny",
      lastName: "Fanatic",
      password: "123",
    } as CreateAccountDto,

    update: {
      gender: "male",
      preference: "female",
      birthday: new Date(2005, 1, 1),
      interests: ["Fig ", "Grapes", "InteractionTesting"],
    } as UpdateUserDto,
  },
};
