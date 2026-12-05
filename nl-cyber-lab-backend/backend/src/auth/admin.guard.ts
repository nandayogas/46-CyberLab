import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { AuthedRequest } from "./auth.guard";

// Harus dipakai bersama AuthGuard (urutannya: AuthGuard lalu AdminGuard).
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (req.user?.admin !== true) throw new ForbiddenException("Khusus administrator");
    return true;
  }
}
