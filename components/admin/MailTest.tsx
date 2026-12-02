"use client";

/* Admin: Status des E-Mail-Versands und Test-Mail mit Fehlermeldung im Klartext */
import { useCallback, useEffect, useState } from "react";

type Eintrag = { zeit: string; ok: boolean; text: string };
type Status = {
  weg: "graph" | "smtp" | null;
  absender: string | null;
  cc: string[];
  felder: Record<string, boolean>;
};
type Antwort = { ok?: boolean; an?: string[]; fehler?: string; status?: Status; letzte?: { mail?: Eintrag; webhook?: Eintrag } };

const zeit = (iso: string) =>
  new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/* Häufige Microsoft-Fehler in verständliche Hinweise übersetzen */
function hinweis(text: string): string | null {
  if (/AADSTS7000215/.test(text)) return "Beim Client-Secret wurde vermutlich die Secret-ID statt des Secret-Werts eingetragen.";
  if (/AADSTS7000222/.test(text)) return "Das Client-Secret ist abgelaufen — bitte von der IT ein neues erstellen lassen.";
  if (/AADSTS90002|AADSTS900021|AADSTS900023/.test(text)) return "Die Tenant-ID ist falsch.";
  if (/AADSTS700016/.test(text)) return "Die Client-ID ist falsch oder gehört zu einem anderen Tenant.";
  if (/sendMail: 403|ErrorAccessDenied|Access is denied/i.test(text))
    return "Microsoft verweigert den Versand: Admin-Zustimmung für Mail.Send fehlt oder das Absender-Postfach ist für die App nicht freigegeben (Änderungen können bis zu 1 Stunde dauern).";
  if (/sendMail: 404|ErrorInvalidUser|MailboxNotEnabledForRESTAPI|ResourceNotFound/i.test(text))
    return "Das Absender-Postfach (MAIL_FROM) wurde nicht gefunden oder ist nicht für die Graph-API freigegeben.";
  if (/sendMail: 401|InvalidAuthenticationToken/i.test(text)) return "Anmeldung bei Microsoft Graph fehlgeschlagen — Berechtigung bzw. Zustimmung prüfen.";
  if (/Webhook|Antwort 4\d\d|Antwort 5\d\d|Nicht erreichbar/.test(text)) return null;
  return null;
}

export default function MailTest() {
  const [daten, setDaten] = useState<Antwort | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [ergebnis, setErgebnis] = useState<Antwort | null>(null);

  const laden = useCallback(async () => {
    const res = await fetch("/api/admin/mail", { cache: "no-store" }).catch(() => null);
    setDaten(res?.ok ? ((await res.json()) as Antwort) : null);
  }, []);

  useEffect(() => {
    laden();
  }, [laden]);

  const testen = async () => {
    setLaeuft(true);
    setErgebnis(null);
    const res = await fetch("/api/admin/mail", { method: "POST" }).catch(() => null);
    const a = (await res?.json().catch(() => null)) as Antwort | null;
    setErgebnis(a ?? { ok: false, fehler: "Keine Antwort vom Server (" + (res?.status ?? "Netzwerkfehler") + ")." });
    if (a) setDaten(a);
    setLaeuft(false);
  };

  const s = daten?.status;
  const mail = daten?.letzte?.mail;
  const webhook = daten?.letzte?.webhook;

  return (
    <div className="adm-mailtest">
      {!s ? (
        <p className="adm-hinweis">Status wird geladen …</p>
      ) : (
        <>
          <dl>
            <dt>Versandweg</dt>
            <dd>{s.weg === "graph" ? "Microsoft 365 (Graph)" : s.weg === "smtp" ? "SMTP" : <span className="adm-warn">nicht eingerichtet</span>}</dd>
            <dt>Absender</dt>
            <dd>{s.absender ?? <span className="adm-warn">MAIL_FROM fehlt</span>}</dd>
            <dt>Kopie (CC)</dt>
            <dd>{s.cc.length ? s.cc.join(", ") : "—"}</dd>
          </dl>
          <p className="adm-felder-status">
            {Object.entries(s.felder).map(([k, an]) => (
              <span key={k} className={an ? "an" : ""} title={an ? "gesetzt" : "nicht gesetzt"}>
                {an ? "✓" : "–"} {k}
              </span>
            ))}
          </p>
        </>
      )}

      {mail && (
        <p className={"adm-letzte" + (mail.ok ? " ok" : " fehler")}>
          <b>Letzte E-Mail ({zeit(mail.zeit)}):</b> {mail.ok ? "gesendet — " + mail.text : mail.text}
          {!mail.ok && hinweis(mail.text) && <em>{hinweis(mail.text)}</em>}
        </p>
      )}
      {webhook && (
        <p className={"adm-letzte" + (webhook.ok ? " ok" : " fehler")}>
          <b>Letzter Webhook ({zeit(webhook.zeit)}):</b> {webhook.text}
        </p>
      )}

      <button className="adm-btn klein" type="button" disabled={laeuft || !s} onClick={testen}>
        {laeuft ? "Sende …" : "Test-Mail senden" + (s ? " an " + (s.cc.length ? s.cc.join(", ") : s.absender ?? "—") : "")}
      </button>
      {ergebnis && (
        <p className={"adm-letzte" + (ergebnis.ok ? " ok" : " fehler")} role="status">
          {ergebnis.ok ? "✓ Test-Mail wurde von Microsoft angenommen — bitte Posteingang (und Spam) prüfen." : "✗ " + ergebnis.fehler}
          {!ergebnis.ok && ergebnis.fehler && hinweis(ergebnis.fehler) && <em>{hinweis(ergebnis.fehler)}</em>}
        </p>
      )}
      <p className="adm-hinweis">Die Test-Mail geht nur an die CC-Adresse (bzw. das Absender-Postfach), nicht an Berater oder Kunden. Fehler werden seit dem letzten Neustart der App gemerkt.</p>
    </div>
  );
}
