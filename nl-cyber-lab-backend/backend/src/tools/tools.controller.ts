import { BadRequestException, Body, Controller, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthedRequest } from "../auth/auth.guard";
import { ToolsService } from "./tools.service";

@Controller("tools")
export class ToolsController {
  constructor(private tools: ToolsService) {}

  // Menjalankan tool buatan admin di sandbox. Hanya input (stdin) yang dikirim klien.
  @UseGuards(AuthGuard)
  @Post(":id/run")
  @HttpCode(HttpStatus.OK)
  run(@Param("id") id: string, @Body() body: unknown, @Req() req: AuthedRequest) {
    const raw = typeof body === "object" && body !== null ? (body as { input?: unknown }).input : undefined;
    if (raw !== undefined && typeof raw !== "string") {
      throw new BadRequestException("Field input harus berupa teks.");
    }
    const token = (req.headers["authorization"] ?? "").slice(7);
    return this.tools.runCustomTool(req.user!.uid, token, id, raw ?? "");
  }
}
