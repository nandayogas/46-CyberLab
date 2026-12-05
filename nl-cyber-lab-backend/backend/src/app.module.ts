import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { RedisModule } from "./redis/redis.module";
import { AuthModule } from "./auth/auth.module";
import { AuditModule } from "./audit/audit.module";
import { HealthController } from "./health/health.controller";
import { MeController } from "./me/me.controller";
import { AdminController } from "./admin/admin.controller";
import { ToolsModule } from "./tools/tools.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    AuthModule,
    AuditModule,
    ToolsModule,
  ],
  controllers: [HealthController, MeController, AdminController],
})
export class AppModule {}
