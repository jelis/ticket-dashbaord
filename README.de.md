# SupportDesk — Architektur & Schnellstart (Deutsch)

Kurzfassung auf Deutsch. Ausführliche Dokumentation: [README.md](README.md), [ARCHITECTURE.md](ARCHITECTURE.md), [TESTING.md](TESTING.md) (Englisch).

## App starten

**Mit Docker (ein Befehl):**

```bash
cp .env.example .env   # funktionierende Standardwerte für lokal
docker compose up
```

Das startet PostgreSQL 16, wendet die Drizzle-Migrationen an, lädt die Demo-Daten (2 Mandanten, 14 Agenten, 100 Tickets) und serviert die App unter **<http://localhost:3000>**. Anmeldung: auf `/login` einfach ein Demo-Konto anklicken — kein Passwort nötig.

**Lokal (nur Datenbank im Container):**

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres   # nur die Datenbank
pnpm db:migrate                 # Migrationen anwenden
pnpm db:seed                    # Demo-Daten laden (löscht und befüllt neu)
pnpm dev                        # http://localhost:3000
```

Tests: `pnpm test` (Unit- und Komponententests), `pnpm test:e2e` (Playwright, Datenbank muss laufen), `pnpm storybook` (Komponentenkatalog auf Port 6006).

## Architektur in Kürze

**Stack:** Next.js 15 (App Router, TypeScript strict), Tailwind CSS v4 + shadcn/ui, Drizzle ORM auf PostgreSQL 16, TanStack Query v5, Vitest + Playwright + Storybook.

**Ein Prozess statt getrenntem Backend.** Die REST-API liegt als Route-Handler unter `src/app/api` — ein Build, ein Deployment, geteilte Typen und Zod-Schemata zwischen Client und Server. Die Geschäftslogik lebt framework-unabhängig in Service-Modulen (`src/lib/services`) und könnte später ohne Umschreiben in einen eigenständigen Dienst wandern. Schichten: Route-Handler (dünn: validieren → Service → antworten) → Services (Geschäftsregeln) → Drizzle/PostgreSQL.

**Frontend ↔ Backend.** Die Seiten sind Client-Komponenten, die über einen typisierten Fetch-Wrapper (`src/lib/api-client.ts`) und TanStack-Query-Hooks mit der API sprechen. Mutationen aktualisieren den Cache optimistisch mit Rollback bei Fehlern; jede Eingabe wird zweimal mit Zod validiert — im Browser für die UX, am Server als verbindlicher Vertrag.

**Status-Lebenszyklus.** `open → in_progress → resolved → closed`, streng linear, einmal als Übergangs-Map in `src/lib/services/ticket-status.ts` kodiert. Zwei bewusste Verschärfungen: ein Ticket ohne Bearbeiter kann nicht in Arbeit gehen, und „mindestens ein Kommentar, der die Lösung beschreibt" ist als expliziter Lösungsvermerk (`isResolutionNote`) modelliert. Der Statuswechsel läuft in einer Transaktion mit Zeilensperre; ungültige Übergänge lehnt die API mit HTTP 400 und verständlicher Meldung ab, und die UI zeigt von vornherein nur gültige Übergänge an.

**Ähnliche Tickets (Wissens-Wiederverwendung).** `GET /api/tickets/[id]/related?n=3` bewertet alle Tickets des Mandanten mit einem gewichteten Hybrid-Score:

```text
Score = 0,45 · Kosinus-Ähnlichkeit (Titel + Beschreibung)
      + 0,25 · gleiche Kategorie
      + 0,20 · Tag-Überlappung (Jaccard)
      + 0,10 · gemeinsame Verweise (PR/Epic/Commit/#Ticket)
```

Begründung: Textähnlichkeit allein übersieht gleich gelagerte Probleme in anderen Worten, Kategorie/Tags allein liefern nur oberflächlich Ähnliches — die Mischung bleibt erklärbar (die UI zeigt den Score pro Vorschlag). Das Scoring ist reines TypeScript (`src/lib/services/hybrid-related-tickets.ts`), sodass später gespeicherte Embeddings (pgvector) einsteckbar sind.

**Mandantenfähigkeit (Bonus).** Gemeinsames Schema mit `tenant_id`-Diskriminator; Tickets, Agenten und Kommentare sind pro Mandant isoliert. Admins und Agenten sind serverseitig über die Session an ihren Mandanten gebunden (ein gefälschter `x-tenant-id`-Header wird ignoriert); nur Super-Admins wählen den Mandanten über den Organisations-Umschalter. Jede Query filtert nach `tenant_id`, jeder Insert stempelt ihn serverseitig — mandantenfremde Zugriffe sehen aus wie „nicht gefunden" (404).

**Rollen.** Demo-Login ohne Passwort (bewusst, damit jede Rolle mit einem Klick erlebbar ist), aber echte serverseitige Durchsetzung: Super-Admin (Plattform), Admin (verwaltet seinen Mandanten), Agent (bearbeitet Tickets). Session als HMAC-signiertes `httpOnly`-Cookie.

**Tests.** Reine Service-Tests für die Geschäftsregeln, Route-Tests für den API-Vertrag, Storybook-Stories als Komponententests in echtem Chromium (inkl. Barrierefreiheits-Checks) und ein Playwright-Durchstich durch den kompletten Weg: anmelden → Ticket anlegen → Lebenszyklus inkl. abgelehnter Übergang → Lösungsvermerk → lösen → ähnliche Tickets.

**Wichtigste Abwägungen.** Keine Paginierung (Demo-Maßstab; Cursor-Paginierung als nächster Schritt), Anfragesteller sind Agenten (kein Kunden-Modell in der Aufgabe), Client-seitiges Rendering (internes Tool, kein SEO), Demo-Auth statt echtem Provider. Details und nächste Schritte: [ARCHITECTURE.md](ARCHITECTURE.md#trade-offs-and-next-steps).
