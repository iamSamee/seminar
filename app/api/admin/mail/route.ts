import { NextResponse } from "next/server";
import { pruefeAnfrage } from "@/lib/admin-auth";
import { letzterStand } from "@/lib/diagnose";
import { mailStatus, testMailSenden } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Status des Mailversands (welche Einstellungen gesetzt sind, letzte Fehler) */
export async function GET(req: Request) {
  const fehlerAntwort = await pruefeAnfrage(req);
  if (fehlerAntwort) return fehlerAntwort;
  return NextResponse.json({ ok: true, status: mailStatus(), letzte: letzterStand() });
}

/* Test-Mail an die CC-Adressen senden und Ergebnis/Fehler zurückgeben */
export async function POST(req: Request) {
  const fehlerAntwort = await pruefeAnfrage(req);
  if (fehlerAntwort) return fehlerAntwort;
  const ergebnis = await testMailSenden();
  return NextResponse.json({ ...ergebnis, status: mailStatus(), letzte: letzterStand() });
}
