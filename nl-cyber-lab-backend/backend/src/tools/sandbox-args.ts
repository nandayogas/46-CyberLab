import { SANDBOX_LANGUAGES, type LanguageId } from "./languages";

export type DockerRunOptions = {
  name: string;
  hostDir: string; // folder absolut berisi file sumber; di-mount read-only
  language: LanguageId;
  memory: string;
  cpus: string;
  pidsLimit: number;
};

// Argumen `docker run` untuk sandbox. Tiap flag membatasi satu jalur serangan:
// - --network none: tanpa akses jaringan
// - --read-only + tmpfs noexec: filesystem root tidak bisa ditulis, /tmp tidak bisa dieksekusi
// - --user nobody, --cap-drop ALL, no-new-privileges: tanpa hak root dan tanpa capability
// - memori, CPU, PID, ukuran file, dan jumlah file descriptor dibatasi
// - --pull never: tidak pernah mengunduh image saat runtime
export function buildDockerArgs(o: DockerRunOptions): string[] {
  if (!/^nlrun-[0-9a-f-]{36}$/.test(o.name)) throw new Error("Nama container tidak valid");
  if (!o.hostDir.startsWith("/")) throw new Error("hostDir harus berupa path absolut");
  const spec = SANDBOX_LANGUAGES[o.language];
  return [
    "run", "--rm", "-i",
    "--name", o.name,
    "--pull", "never",
    "--network", "none",
    "--read-only",
    "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=32m",
    "--memory", o.memory,
    "--memory-swap", o.memory,
    "--cpus", o.cpus,
    "--pids-limit", String(o.pidsLimit),
    "--cap-drop", "ALL",
    "--security-opt", "no-new-privileges",
    "--user", "65534:65534",
    "--ulimit", "nofile=256:256",
    "--ulimit", "fsize=5242880:5242880",
    "-e", "PYTHONDONTWRITEBYTECODE=1",
    "-v", `${o.hostDir}:/app:ro`,
    "-w", "/tmp",
    spec.image,
    ...spec.cmd,
  ];
}
