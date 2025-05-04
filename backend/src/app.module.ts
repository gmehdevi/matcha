import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { DbModule } from './db/db.module';
import { BlockedController } from './blocked/blocked.controller';

@Module({
  imports: [UsersModule, AuthModule, DbModule],
  controllers: [BlockedController],
})
export class AppModule {}
