/* Nur serverseitig: letzte Fehler von E-Mail und Webhook merken, damit der
   Admin-Bereich sie anzeigen kann (auf manchen Hostings sind die App-Logs
   nicht einsehbar). Liegt nur im Arbeitsspeicher — nach Neustart leer. */
export type Bereich = "mail" | "webhook";
type Eintrag = { zeit: string; ok: boolean; text: string };

/* auf globalThis, weil Next.js Module je Route getrennt laden kann */
const g = globalThis as typeof globalThis & { __skDiagnose?: Partial<Record<Bereich, Eintrag>> };
const letzte = (g.__skDiagnose ??= {});

export function merke(bereich: Bereich, ok: boolean, text = "") {
  letzte[bereich] = { zeit: new Date().toISOString(), ok, text: text.slice(0, 1000) };
}

export const letzterStand = () => ({ ...letzte });
