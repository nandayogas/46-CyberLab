import {
  BadRequestException, ForbiddenException, HttpException, HttpStatus, Injectable,
  NotFoundException, ServiceUnavailableException,
} from "@nestjs/common";
import { RedisService } from "../redis/redis.service";
import { SandboxService, type SandboxResult } from "./sandbox.service";
import { fetchCustomToolDoc, UpstreamError } from "./firestore-rest";
import { isLanguageId, limits } from "./languages";

// Id dokumen Firestore dibuat otomatis (20 karakter alfanumerik).
const TOOL_ID = /^[A-Za-z0-9]{10,40}$/;

@Injectable()
export class ToolsService {
  constructor(private sandbox: SandboxService, private redis: RedisService) {}

  async runCustomTool(uid: string, idToken: string, toolId: string, input: string): Promise<SandboxResult> {
    if (!TOOL_ID.test(toolId)) throw new BadRequestException("ID tool tidak valid.");
    const cfg = limits();
    if (input.length > cfg.maxInputChars) {
      throw new HttpException("Input terlalu besar.", HttpStatus.PAYLOAD_TOO_LARGE);
    }
    await this.consumeRateLimit(uid, cfg.runsPerMinute);

    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) throw new ServiceUnavailableException("FIREBASE_PROJECT_ID belum diatur di server.");

    // Kode diambil di sisi server. Klien tidak pernah mengirim kode yang akan dijalankan.
    let data: Record<string, unknown> | null;
    try {
      data = await fetchCustomToolDoc(projectId, toolId, idToken);
    } catch (e) {
      if (e instanceof UpstreamError && e.status === 403) {
        throw new ForbiddenException("Akun Anda tidak dapat mengakses tool ini.");
      }
      throw new ServiceUnavailableException("Gagal membaca tool dari Firestore.");
    }
    if (!data) throw new NotFoundException("Tool tidak ditemukan.");
    if (data.enabled !== true) throw new ForbiddenException("Tool ini sedang dinonaktifkan oleh administrator.");

    const language = data.language;
    if (!isLanguageId(language)) throw new ServiceUnavailableException("Bahasa tool ini tidak didukung runtime.");
    const source = data.source;
    if (typeof source !== "string" || !source.trim()) throw new ServiceUnavailableException("Source code tool kosong.");
    if (source.length > cfg.maxSourceChars) throw new ServiceUnavailableException("Source code melebihi batas.");

    return this.sandbox.run(language, source, input);
  }

  // Pembatas per pengguna: jendela 60 detik lewat INCR di Redis. Gagal tertutup jika Redis mati.
  private async consumeRateLimit(uid: string, perMinute: number): Promise<void> {
    const key = `rl:tools-run:${uid}`;
    let count: number;
    try {
      count = await this.redis.client.incr(key);
      if (count === 1) await this.redis.client.expire(key, 60);
    } catch {
      throw new ServiceUnavailableException("Layanan pembatas permintaan (Redis) tidak tersedia.");
    }
    if (count > perMinute) {
      throw new HttpException("Terlalu banyak permintaan. Coba lagi dalam satu menit.", HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}
