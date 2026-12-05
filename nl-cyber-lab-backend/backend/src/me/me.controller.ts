import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, AuthedRequest } from "../auth/auth.guard";
import { PrismaService } from "../prisma/prisma.service";

@Controller("me")
export class MeController {
  constructor(private prisma: PrismaService) {}

  // Membuat atau memperbarui profil lokal sesuai identitas dari token Firebase.
  @UseGuards(AuthGuard)
  @Get()
  async me(@Req() req: AuthedRequest) {
    const u = req.user!;
    const role = u.admin === true ? "admin" : "user";
    return this.prisma.user.upsert({
      where: { uid: u.uid },
      update: { email: u.email ?? null, role },
      create: { uid: u.uid, email: u.email ?? null, role },
    });
  }
}
