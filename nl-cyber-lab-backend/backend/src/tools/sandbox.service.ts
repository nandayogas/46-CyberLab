import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { spawn } from "child_process";
import { chmod, mkdtemp, rm, writeFile } from "fs/promises";
import { randomUUID } from "crypto";
import { tmpdir } from "os";
import { join } from "path";
import { buildDockerArgs } from "./sandbox-args";
import { SANDBOX_LANGUAGES, limits, type LanguageId } from "./languages";

export type SandboxResult = {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  truncated: boolean;
  durationMs: number;
};

// Menjalankan kode di container Docker terisolasi. Setiap eksekusi memakai container baru
// yang dihapus setelah selesai (--rm). Tidak ada eksekusi kode di proses backend.
@Injectable()
export class SandboxService {
  private running = 0;

  async run(language: LanguageId, source: string, input: string): Promise<SandboxResult> {
    if (this.running >= limits().maxConcurrent) {
      throw new ServiceUnavailableException("Sandbox sedang sibuk. Coba lagi sebentar.");
    }
    this.running++;
    try {
      return await this.runInTempDir(language, source, input);
    } finally {
      this.running--;
    }
  }

  // Menulis kode ke folder sementara, menjalankannya, lalu menghapus folder tersebut.
  private async runInTempDir(language: LanguageId, source: string, input: string): Promise<SandboxResult> {
    const dir = await mkdtemp(join(tmpdir(), "nlrun-"));
    try {
      const file = join(dir, SANDBOX_LANGUAGES[language].file);
      await writeFile(file, source, { encoding: "utf8", mode: 0o644 });
      await chmod(file, 0o644);
      await chmod(dir, 0o755);
      return await this.exec(language, dir, input);
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  private exec(language: LanguageId, dir: string, input: string): Promise<SandboxResult> {
    const cfg = limits();
    const name = `nlrun-${randomUUID()}`;
    const args = buildDockerArgs({
      name,
      hostDir: dir,
      language,
      memory: cfg.memory,
      cpus: cfg.cpus,
      pidsLimit: cfg.pidsLimit,
    });
    const started = Date.now();

    return new Promise<SandboxResult>((resolve, reject) => {
      const child = spawn("docker", args, { stdio: ["pipe", "pipe", "pipe"] });
      const bufs = { out: [] as Buffer[], err: [] as Buffer[] };
      const sizes = { out: 0, err: 0 };
      let truncated = false;
      let timedOut = false;
      let settled = false;

      const take = (k: "out" | "err", chunk: Buffer) => {
        const room = cfg.maxOutputBytes - sizes[k];
        if (room <= 0) {
          truncated = true;
          return;
        }
        const part = chunk.subarray(0, room);
        bufs[k].push(part);
        sizes[k] += part.length;
        if (part.length < chunk.length) truncated = true;
      };

      child.stdout.on("data", (c: Buffer) => take("out", c));
      child.stderr.on("data", (c: Buffer) => take("err", c));
      child.stdin.on("error", () => undefined); // container bisa berhenti lebih dulu (EPIPE)
      child.stdin.end(input, "utf8");

      const timer = setTimeout(() => {
        timedOut = true;
        const killer = spawn("docker", ["kill", name], { stdio: "ignore" });
        killer.on("error", () => undefined);
      }, cfg.timeoutMs);

      child.on("error", () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new ServiceUnavailableException("Docker tidak tersedia di server runtime."));
      });

      child.on("close", (code: number | null) => {
        clearTimeout(timer);
        if (settled) return;
        settled = true;
        const stderr = Buffer.concat(bufs.err).toString("utf8");
        if (code === 125 && /Unable to find image|pull access denied|No such image/i.test(stderr)) {
          reject(new ServiceUnavailableException(
            "Image sandbox untuk bahasa ini belum tersedia. Jalankan scripts/pull-sandbox-images.sh di server."
          ));
          return;
        }
        resolve({
          stdout: Buffer.concat(bufs.out).toString("utf8"),
          stderr,
          exitCode: code ?? -1,
          timedOut,
          truncated,
          durationMs: Date.now() - started,
        });
      });
    });
  }
}
