import { Module } from "@nestjs/common";
import { UsersModule } from "./users/users.module";
import { AuthModule } from "./auth/auth.module";
import { DbModule } from "./db/db.module";
import { BlockedController } from "./blocked/blocked.controller";
import { RelationsController } from "./relations/relations.controller";
import { FameController } from "./fame/fame.controller";
import { RecommendedController } from "./recommended/recommended.controller";

@Module({
  imports: [UsersModule, AuthModule, DbModule],
  controllers: [
    BlockedController,
    RelationsController,
    FameController,
    RecommendedController,
  ],
})
export class AppModule {}
