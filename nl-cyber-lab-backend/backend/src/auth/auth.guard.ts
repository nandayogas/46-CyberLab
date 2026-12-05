import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { firebaseAdmin } from "./firebase";

export type AuthedRequest = {
  headers: Record<string, string | undefined>;
  user?: { uid: string; email?: string; admin?: boolean };
};

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers["authorization"];
    if (!header?.startsWith("Bearer ")) throw new UnauthorizedException();
    try {
      req.user = await firebaseAdmin().auth().verifyIdToken(header.slice(7));
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
