import { Module } from "@nestjs/common";
import { MessagesController } from "./messages.controller";
import { DbModule } from "../db/db.module";
import { MessagesService } from "./messages.service";

@Module({
  imports: [DbModule],
  controllers: [MessagesController],
  providers: [MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {}
