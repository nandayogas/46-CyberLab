"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, onSnapshot, type DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { ToolOverride } from "@/lib/data";
import { TOOLS, type Category, type ToolDef } from "./registry";
import { CUSTOM_COLLECTION, LANGUAGES, isCategory, isLanguageId } from "./custom-types";

export type ResolvedTool = ToolDef & { enabled: boolean };

// Mengubah dokumen customTools menjadi definisi tool. Dokumen yang tidak valid dilewati.
export function toCustomTool(id: string, d: DocumentData): ResolvedTool | null {
  if (!isLanguageId(d.language)) return null;
  const language = d.language;
  const category: Category = isCategory(d.category) ? d.category : "dev";
  return {
    id,
    name: typeof d.name === "string" && d.name ? d.name : "Tool tanpa nama",
    category,
    description: typeof d.description === "string" ? d.description : "",
    docs: `Dijalankan di sandbox terisolasi dengan ${LANGUAGES[language].label}. Tidak ada akses jaringan.`,
    available: true,
    icon: typeof d.icon === "string" ? d.icon : undefined,
    custom: {
      language,
      source: typeof d.source === "string" ? d.source : "",
      version: typeof d.version === "number" ? d.version : 1,
    },
    enabled: d.enabled !== false,
  };
}

// Menggabungkan tool bawaan (registry + toolConfig) dengan tool buatan admin (customTools).
// Tool buatan admin memakai snapshot realtime, sehingga langsung muncul di katalog.
export function useTools(refreshKey = 0) {
  const [overrides, setOverrides] = useState<Map<string, ToolOverride>>(new Map());
  const [customs, setCustoms] = useState<ResolvedTool[]>([]);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [customLoaded, setCustomLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getDocs(collection(db, "toolConfig"))
      .then((snap) => {
        if (!alive) return;
        const map = new Map<string, ToolOverride>();
        snap.forEach((d) => map.set(d.id, d.data() as ToolOverride));
        setOverrides(map);
        setError(null);
      })
      .catch(() => {
        if (alive) setError("Gagal memuat pengaturan tools dari Firestore.");
      })
      .finally(() => {
        if (alive) setConfigLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, CUSTOM_COLLECTION),
      (snap) => {
        const list: ResolvedTool[] = [];
        snap.forEach((d) => {
          const t = toCustomTool(d.id, d.data());
          if (t) list.push(t);
        });
        list.sort((a, b) => a.name.localeCompare(b.name, "id"));
        setCustoms(list);
        setCustomLoaded(true);
        setError(null);
      },
      () => {
        setError("Gagal memuat tools buatan admin dari Firestore.");
        setCustomLoaded(true);
      }
    );
    return unsub;
  }, []);

  const tools = useMemo<ResolvedTool[]>(() => {
    const builtIn = TOOLS.map((t) => {
      const o = overrides.get(t.id) ?? {};
      return {
        ...t,
        name: o.name ?? t.name,
        description: o.description ?? t.description,
        category: (o.category as Category | undefined) ?? t.category,
        enabled: o.enabled ?? true,
      };
    });
    return [...builtIn, ...customs];
  }, [overrides, customs]);

  return { tools, loaded: configLoaded && customLoaded, error };
}
