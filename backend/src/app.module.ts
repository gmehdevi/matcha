import { Module } from "@nestjs/common";
import { UsersModule } from "./users/users.module";
import { AuthModule } from "./auth/auth.module";
import { DbModule } from "./db/db.module";
import { BlockedController } from "./blocked/blocked.controller";
import { RelationsController } from "./relations/relations.controller";
import { FameController } from "./fame/fame.controller";
import { RecommendedController } from "./recommended/recommended.controller";
import { AppController } from "./app.controller";
import { NotificationsController } from "./notifications/notifications.controller";
import { ChatController } from "./chat/chat.controller";
import { EventsModule } from "./events/events.module";
import { PostgresListenerService } from "./postgres-listener/postgres-listener.service";
import { MatchesController } from "./matches/matches.controller";
import { UploadController } from "./upload/upload.controller";
import { TagsController } from "./tags/tags.controller";

@Module({
  imports: [UsersModule, AuthModule, DbModule, EventsModule],
  controllers: [
    BlockedController,
    RelationsController,
    FameController,
    RecommendedController,
    AppController,
    NotificationsController,
    ChatController,
    MatchesController,
    UploadController,
    TagsController,
  ],
  providers: [PostgresListenerService],
})
export class AppModule {}
