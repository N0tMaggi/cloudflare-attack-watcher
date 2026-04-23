import { z } from "zod";
import type { Rule } from "./rule-types";

export const AppConfigSchema = z.object({
  zoneIds: z.array(z.string()).default([]),
  pollInterval: z.number().min(30).max(300).default(60),
  lookbackMinutes: z.number().min(1).max(60).default(15),
  rules: z.array(z.any()).default([]),
  ui: z
    .object({
      theme: z.enum(["dark", "light", "system"]).default("dark"),
      accent: z.string().default("#f97316"),
      density: z.enum(["comfy", "compact"]).default("comfy"),
      reduceMotion: z.boolean().default(false),
      autoStart: z.boolean().default(false),
      sidebarCollapsed: z.boolean().default(false),
    })
    .default({}),
  alerts: z
    .object({
      enabled: z.boolean().default(true),
      dnd: z
        .object({
          start: z.string().default("22:00"),
          end: z.string().default("08:00"),
        })
        .nullable()
        .default(null),
      defaultSound: z.string().default("chime"),
    })
    .default({}),
});

export type AppConfig = z.infer<typeof AppConfigSchema> & { rules: Rule[] };

export const DEFAULT_CONFIG: AppConfig = AppConfigSchema.parse({}) as AppConfig;
