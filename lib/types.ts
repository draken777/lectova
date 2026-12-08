// Row shapes from supabase/schema.sql that the UI uses.

export type ClassRow = {
  id: string;
  name: string;
  color: string;
  emoji: string;
};

export type SlotRow = {
  id: string;
  class_id: string;
  weekday: number; // 1 = Monday … 7 = Sunday
  start_time: string; // "10:00:00"
  end_time: string;
};

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const CLASS_EMOJIS = ["📘", "🧮", "⚛️", "💻", "🧪", "📊", "🌍", "✏️", "🎨", "💼"] as const;

export const CLASS_COLORS = [
  "#6366f1", "#ec4899", "#f59e0b", "#10b981", "#0ea5e9", "#ef4444", "#8b5cf6", "#64748b",
] as const;

/** Where notes go when the student hasn't picked (or created) a class. Created on first use. */
export const GENERAL_CLASS = { name: "General", emoji: "📘", color: "#64748b" } as const;
