import {
  Activity, Bug, Code, Cpu, Database, Eye, FileCode, Globe, Key, Lock,
  Network, Search, Shield, Terminal, Wrench, Zap, type LucideIcon,
} from "lucide-react";

// Daftar ikon yang boleh dipilih admin. Disimpan sebagai id string di Firestore.
export const ICON_OPTIONS: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: "terminal", label: "Terminal", Icon: Terminal },
  { id: "shield", label: "Perisai", Icon: Shield },
  { id: "bug", label: "Bug", Icon: Bug },
  { id: "lock", label: "Kunci", Icon: Lock },
  { id: "key", label: "Kunci 2", Icon: Key },
  { id: "globe", label: "Web", Icon: Globe },
  { id: "search", label: "Pencarian", Icon: Search },
  { id: "network", label: "Jaringan", Icon: Network },
  { id: "cpu", label: "CPU", Icon: Cpu },
  { id: "database", label: "Database", Icon: Database },
  { id: "file-code", label: "Kode", Icon: FileCode },
  { id: "code", label: "Code", Icon: Code },
  { id: "eye", label: "Pemantauan", Icon: Eye },
  { id: "activity", label: "Aktivitas", Icon: Activity },
  { id: "zap", label: "Cepat", Icon: Zap },
  { id: "wrench", label: "Alat", Icon: Wrench },
];

export function ToolIcon({ icon, size = 18, className }: { icon?: string; size?: number; className?: string }) {
  const found = ICON_OPTIONS.find((o) => o.id === icon);
  const Icon = found?.Icon ?? Wrench;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
