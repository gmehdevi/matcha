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
      location: {
        x: 43.683331, // Base location
        y: 7.202573,
      },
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
      location: {
        x: 43.86364, // ~31km from Alice
        y: 7.424987,
      },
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
      location: {
        x: 44.04387, // ~63km from Alice
        y: 7.647574,
      },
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
      location: {
        x: 44.22401, // ~95km from Alice
        y: 7.870331,
      },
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
      interests: ["Elderberry", "Fig", "InteractionTesting"],
      location: {
        x: 44.40404, // ~126km from Alice
        y: 8.093251,
      },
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
      interests: ["Fig", "Grapes", "InteractionTesting"],
      location: {
        x: 44.58398, // ~153km from Alice
        y: 8.316327,
      },
    } as UpdateUserDto,
  },
};
