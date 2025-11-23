import { Module } from "@nestjs/common";
import { DbContext } from "./db-context";

@Module({
  providers: [DbContext],
  exports: [DbContext],
})
export class DbModule {}
