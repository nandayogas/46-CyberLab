import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RedisService } from "../redis/redis.service";

@Controller("health")
export class HealthController {
  constructor(private prisma: PrismaService, private redis: RedisService) {}

  @Get()
  async check() {
    const result = {
      status: "ok",
      db: "up",
      redis: "up",
      time: new Date().toISOString(),
    };
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      result.db = "down";
    }
    try {
      await this.redis.client.ping();
    } catch {
      result.redis = "down";
    }
    if (result.db !== "up" || result.redis !== "up") {
      result.status = "degraded";
      throw new ServiceUnavailableException(result);
    }
    return result;
  }
}
