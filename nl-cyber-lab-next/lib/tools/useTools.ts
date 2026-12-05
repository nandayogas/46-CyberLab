"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { ToolOverride } from "@/lib/data";
import { TOOLS, type Category, type ToolDef } from "./registry";

export type ResolvedTool = ToolDef & { enabled: boolean };

// Menggabungkan definisi tool di kode dengan pengaturan dari Firestore (toolConfig).
export function useTools(refreshKey = 0) {
  const [tools, setTools] = useState<ResolvedTool[]>(TOOLS.map((t) => ({ ...t, enabled: true })));
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const snap = await getDocs(collection(db, "toolConfig"));
        const overrides = new Map<string, ToolOverride>();
        snap.forEach((d) => overrides.set(d.id, d.data() as ToolOverride));
        if (!alive) return;
        setTools(
          TOOLS.map((t) => {
            const o = overrides.get(t.id) ?? {};
            return {
              ...t,
              name: o.name ?? t.name,
              description: o.description ?? t.description,
              category: (o.category as Category | undefined) ?? t.category,
              enabled: o.enabled ?? true,
            };
          })
        );
        setError(null);
      } catch {
        if (alive) setError("Gagal memuat pengaturan tools dari Firestore.");
      } finally {
        if (alive) setLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  return { tools, loaded, error };
}
