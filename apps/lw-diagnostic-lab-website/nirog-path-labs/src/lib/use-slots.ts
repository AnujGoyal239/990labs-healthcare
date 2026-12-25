"use client";
import { useDays } from "@990labs/core/site/use-days";
import type { DayView } from "@/server/slots";

export const useSlots = (mode: "home" | "lab" | null) => useDays<DayView>(mode && `/api/slots?mode=${mode}`);
