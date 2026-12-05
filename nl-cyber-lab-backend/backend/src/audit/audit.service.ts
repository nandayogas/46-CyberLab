import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  record(entry: {
    actorUid?: string;
    action: string;
    target?: string;
    ip?: string;
    meta?: Record<string, unknown>;
  }) {
    return this.prisma.auditLog.create({
      data: {
        actorUid: entry.actorUid ?? null,
        action: entry.action,
        target: entry.target ?? null,
        ip: entry.ip ?? null,
        meta: (entry.meta ?? undefined) as never,
      },
    });
  }
}
