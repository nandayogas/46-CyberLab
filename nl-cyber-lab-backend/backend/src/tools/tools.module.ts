import { Module } from "@nestjs/common";
import { ToolsController } from "./tools.controller";
import { ToolsService } from "./tools.service";
import { SandboxService } from "./sandbox.service";

@Module({
  controllers: [ToolsController],
  providers: [ToolsService, SandboxService],
})
export class ToolsModule {}
