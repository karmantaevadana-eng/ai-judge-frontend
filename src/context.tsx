import { createContext, useContext } from "react";
import type { Lang, User } from "./types";
import type { Dict } from "./i18n";

export type Route =
  | { name: "dashboard" }
  | { name: "new" }
  | { name: "history" }
  | { name: "request"; id: string }
  | { name: "library" }
  | { name: "cases" }
  | { name: "case"; id: string }
  | { name: "users" }
  | { name: "audit" };

export interface AppState {
  user: User;
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
  go: (r: Route) => void;
  toast: (msg: string) => void;
}

export const AppCtx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const v = useContext(AppCtx);
  if (!v) throw new Error("useApp must be used inside AppCtx.Provider");
  return v;
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
