type UserQuery = {
  ageMin: number;
  ageMax: number;
  fameMin: number;
  fameMax: number;
  interests: string[];
  maxDistanceKM: number;
};

type Gender = "male" | "female" | "other";
type Loc = { x: number; y: number };

type User = {
  authUserId: number;
  firstName: string;
  lastName: string;
  gender: Gender;
  preference: Gender;
  lastConnect: Date;
  isConnected: boolean;
  location: Loc;
  interests: string[];
};
