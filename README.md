# Virtueller Praxisrundgang „Praxis Dr. Eucken“

Lern-Web-App für Station 5 („Was ist bei Werbung erlaubt?“), MFA, 3. Ausbildungsjahr.
Die Schülerinnen gehen durch eine virtuelle Praxis, untersuchen Werbe-Entwürfe (Video, Bilder, Texte, Bot-Antworten) und markieren problematische Stellen. In Erarbeitung 2 ordnen sie dieselben Markierungen ein und treffen eine Freigabeentscheidung.

*Fiktive Unterrichtsmaterialien, KI-gestützt erstellt. Alle Personen, Praxen und Inhalte sind ausgedacht.*

---

## Inhalt

1. [Was ist im Ordner?](#1-was-ist-im-ordner)
2. [Auf dem Mac starten](#2-auf-dem-mac-starten)
3. [Ablauf im Unterricht](#3-ablauf-im-unterricht)
4. [Lehrkraft-Ansicht](#4-lehrkraft-ansicht)
5. [Editor: Räume, Medien und Texte](#5-editor-räume-medien-und-texte)
6. [Musterlösung anlegen](#6-musterlösung-anlegen)
7. [Den Rundgang auf die iPads bringen](#7-den-rundgang-auf-die-ipads-bringen)
8. [Veröffentlichen über GitHub Pages – Schritt für Schritt](#8-veröffentlichen-über-github-pages--schritt-für-schritt)
9. [Checkliste vor der Stunde](#9-checkliste-vor-der-stunde)
10. [Ergebnisse einsammeln und auswerten](#10-ergebnisse-einsammeln-und-auswerten)
11. [Wichtige Hinweise zu Speicher und Datenschutz](#11-wichtige-hinweise-zu-speicher-und-datenschutz)
12. [Wenn etwas nicht klappt](#12-wenn-etwas-nicht-klappt)

---

## 1. Was ist im Ordner?

| Datei / Ordner | Bedeutung |
|---|---|
| `index.html` | Die App selbst |
| `Starten.command` | Startet die App auf Ihrem Mac (Doppelklick) |
| `css/`, `js/`, `icons/` | Gestaltung, Programmteile, App-Symbole – nicht verändern |
| `sw.js`, `manifest.webmanifest` | Sorgen dafür, dass die App auch bei schlechtem WLAN läuft |
| `README.md` | Diese Anleitung |

Es gibt **keinen Server, keine Anmeldung, keine externen Dienste und kein Tracking**. Alles, was die Schülerinnen eintragen, bleibt auf dem jeweiligen iPad.

Beim ersten Öffnen ist der **Beispiel-Rundgang** schon installiert: Pausenraum (TikTok-Video), Empfang (Instagram-Beitrag mit 3 Bildern), Wartezimmer (TV-Spot mit 6 Folien). Die Inhalte und die Musterlösung stammen aus M8.1, M8.3a–c und M8.7. Die Entwürfe sind gezeichnete Bilder; Sie können sie im Editor jederzeit durch echte Videos oder Fotos ersetzen.

---

## 2. Auf dem Mac starten

Die App muss über eine Web-Adresse geöffnet werden. Ein einfacher Doppelklick auf `index.html` funktioniert **nicht** (der Browser blockiert dann die Programmteile).

1. Doppelklicken Sie auf **`Starten.command`**.
2. Beim allerersten Mal meldet macOS evtl. „kann nicht geöffnet werden, da es von einem nicht verifizierten Entwickler stammt“. Dann: **Rechtsklick** auf `Starten.command` → **Öffnen** → **Öffnen** bestätigen.
3. Es öffnet sich ein Terminal-Fenster und kurz danach der Browser mit `http://localhost:8765`.
4. Zum Beenden schließen Sie das Terminal-Fenster.

Der Mac-Start ist zum **Vorbereiten** gedacht (Editor, Medien hochladen, Export). Für die iPads siehe Abschnitt 7.

---

## 3. Ablauf im Unterricht

**Start:** Die Startseite zeigt die drei Entwürfe mit den zugehörigen Gruppen. Ein Tipp auf die eigene Gruppe (A1, A2, B1, …) öffnet **direkt den Entwurf** – beim Video mit großem Knopf „Video starten“. Wird der Link später erneut geöffnet, landet die Gruppe wieder direkt bei ihrem Entwurf. Über „Gruppe wechseln“ kommt man zurück zur Auswahl.

**Kopfleiste:**
- **1 · Markieren** / **2 · Einordnen** – Umschalter für die Phase (Erarbeitung 1 / 2).
- **Gruppe …** – zurück zur Gruppenauswahl.
- **Ergebnis** – Ergebnisübersicht der Gruppe.

**Grundsatz:** Markiert werden nur problematische Stellen. Jeder Entwurf enthält genau **4 problematische Stellen**; unproblematische Inhalte (T2, I2, I5, W1, W6) bleiben normal sichtbar und müssen nicht markiert werden.

**Erarbeitung 1 – Markieren** (keine Kategorien und keine Fachbegriffe sichtbar):
- **Video:** Mit „Pause“ anhalten (oder einfach ins Bild tippen – das hält ebenfalls an), dann auf eine **beliebige Stelle** im Bild tippen. Es entsteht ein nummerierter Pin mit Zeitpunkt. Pins sind nur sichtbar, wenn das Video an dieser Stelle steht (±1 Sekunde). Rote Striche auf der Zeitleiste zeigen alle Markierungen; Antippen springt dorthin.
- **Bilder/Karussell:** Wischen oder mit „Bild weiter“ blättern, dann ins Bild tippen.
- **Wartezimmer-TV:** Der Spot läuft in Dauerschleife. Antippen hält an, dann noch einmal tippen zum Markieren.
- **Texte** (Beschreibung, Hashtags, Kommentare, Bot-Vorschau): Ein Wort antippen wählt es aus, ein zweites Wort erweitert die Auswahl bis dorthin. Unten erscheint „Markierung anlegen“. Auch die normale iPad-Textauswahl (lange drücken) funktioniert.
- **Speichern:** Jede Markierung wird sofort automatisch auf dem iPad gespeichert. In der Seitenleiste steht „Gespeichert um … Uhr“.
- **Sicherung speichern** (Seitenleiste): legt zusätzlich eine Datei in der Dateien-App unter „Downloads“ ab. Falls die Markierungen beim erneuten Öffnen des Links einmal fehlen (z. B. weil der Link aus der TaskCards-App statt aus Safari geöffnet wurde), lädt die Gruppe sie auf der Startseite unter **„Sicherung laden“** zurück. Vorhandene Markierungen bleiben dabei erhalten, nichts wird doppelt.
- Im Panel von unten: Notiz eintragen, bei Unsicherheit **„? Wir sind unsicher“** (Pin wird gelb), **Speichern**.
- Pins lassen sich **verschieben** (Pin ziehen oder im Panel „Verschieben“), **bearbeiten** und **löschen**.
- Rechts bzw. unten steht die Liste **„Unsere Markierungen“**. Antippen springt zur Stelle und öffnet das Panel.

**Erarbeitung 2 – Einordnen:** Umschalter oben auf „2 · Einordnen“ stellen. Jetzt erscheinen im Panel die drei Formen **anpreisend, irreführend, vergleichend** und das Feld **Begründung**. Erweist sich eine Markierung als unproblematisch, wird sie mit **„Doch unproblematisch – Markierung zurücknehmen“** entfernt. Neue Markierungen sind weiterhin möglich.

**Abschluss – Ergebnis:** Oben „Ergebnis“ antippen. In Erarbeitung 2 lässt sich die Übersicht **„nach Kategorien sortiert“** anzeigen – ideal für Präsentation 2 per AirPlay. Antippen einer Markierung springt direkt zur Stelle im Entwurf. Dort stehen alle Markierungen der Gruppe mit Vorschaubild, in Erarbeitung 2 zusätzlich die **Freigabeentscheidung** (freigeben / erst nach Überarbeitung freigeben / nicht freigeben) mit Begründung.
- **Screenshot** für die Taskcard: obere Taste + Lautstärke-hoch gleichzeitig drücken (iPads mit Home-Taste: obere Taste + Home-Taste).
- **Als Datei speichern** bzw. **Teilen (z. B. AirDrop)** – so bekommen Sie das Ergebnis für die Auswertung.
- **Drucken / als PDF** – druckfreundliche Ansicht.

---

## 4. Lehrkraft-Ansicht

Auf der Startseite unten **„Lehrkraft“** antippen und das Passwort eingeben. **Voreingestelltes Passwort: `eucken`** – bitte vor dem Unterricht im Editor unter „Allgemein“ ändern. Groß- und Kleinschreibung spielt keine Rolle.

Das Passwort wird **nicht im Klartext** gespeichert, sondern nur als verschlüsselter Prüfwert (SHA-256) – auch nicht in der Export-Datei. Schülerinnen können es also nicht in den Dateien nachlesen.

Danach erscheinen in der Kopfleiste:
- **Lösungen** – alle Stationen auf einen Blick: jede Stelle mit Bildausschnitt und Pin, Kategorie, Begründung, Entscheidung (behalten/ändern/streichen), erwartete Notiz aus Erarbeitung 1, die **Freigabe-Empfehlung** je Entwurf und die **Prüffragen** (M8.7 Teil B). Mit „Auf dem Entwurf zeigen“ springen Sie in die Station mit eingeblendeter Lösung; „Drucken / als PDF“ ergibt einen Erwartungshorizont zum Ausdrucken.
- **Nach Kategorien** – alle 12 Lösungsstellen der drei Entwürfe in drei Spalten (anpreisend, irreführend, vergleichend) mit Ausschnitt, Station und Begründung. Alle Einträge sind zunächst **verdeckt** und lassen sich einzeln per Tippen aufdecken – so zeigen Sie die Lösung erst nach den Beiträgen der Schülerinnen. Unten der Bereich „Unproblematisch“ (T2, I2, I5, W1, W6).
- **Musterlösung an/aus** – blendet die Musterlösung als leuchtende Pins mit Kategorie über alle Entwürfe ein, zusätzlich als Liste und in der Ergebnisübersicht als Vergleich „Gruppe vs. Musterlösung“.
- **Auswertung** – alle Gruppen einer Station nebeneinander (siehe Abschnitt 10).
- **Editor** – Rundgang bearbeiten.
- **Abmelden**.

In jeder Station erscheint außerdem der Button **„Medien dieses Raums ändern“**, der direkt in den Editor zu diesem Raum führt.

Die Anmeldung gilt, bis Sie „Abmelden“ tippen oder den Browser-Tab schließen.

> Hinweis: Weil die App ohne Server läuft, ist das Passwort ein Schutz vor neugierigen Blicken, aber kein Hochsicherheitsschutz.

---

## 5. Editor: Räume, Medien und Texte

Lehrkraft-Ansicht freischalten → **Editor**. Alle Änderungen werden sofort auf diesem Gerät gespeichert.

### Grundriss und Räume
- Raum **antippen** = bearbeiten, **ziehen** = verschieben, **Griff unten rechts** = Größe ändern.
- **Raum hinzufügen** / **Raum löschen**.
- Pro Raum: Name, Gerätebeschriftung (z. B. „Aylins Smartphone“), Hinweis auf dem Grundriss (z. B. „Entwurf 1 · TikTok-Video“).
- **Gerät:** Smartphone (TikTok-Stil), Tablet (Instagram-Oberfläche), TV-Bildschirm oder Laptop.
- **Inhalt:**
  - **Video** – entweder eine **Videodatei** (MP4/MOV) oder eine **Bildfolge** (Bilder mit Sekundenangabe, so ist der Beispiel-TikTok gebaut; optional mit gesprochenem Text für „Ton an“).
  - **Bilder-Karussell** – mehrere Bilder zum Wischen (Instagram-Beitrag).
  - **Slideshow** – Bilder mit Sekunden pro Folie **oder** ein Video in Dauerschleife.
  - **Nur Texte** – z. B. nur Kommentare.

### Medien hochladen
- **Eigenes TikTok-Video:** In der Station „Medien dieses Raums ändern“ → **„Eigenes Video hochladen“**. Die App stellt automatisch auf das Video um. Anhalten, Spulen, Zeitleiste und Markieren funktionieren genauso wie beim Beispiel.
- **Eigene Instagram-Bilder:** **„Eigene Bilder hinzufügen“** (mehrere auf einmal möglich) oder **„Alle Bilder ersetzen“**. Die Bilder werden als Karussell zum Wischen gezeigt, Hochformat (4:5) und Quadrat werden korrekt dargestellt. Reihenfolge mit „Hoch“/„Runter“ ändern.
- Nach dem Austausch von Medien bitte die **Musterlösung dieses Raums prüfen** – die Pins beziehen sich auf Positionen und Zeitpunkte im alten Material.
- **Videos:** Am besten **MP4 (H.264), höchstens 1080p, möglichst kurz** (15–30 s). iPhone-Videos im HEVC-Format (.mov) laufen auf iPads, aber nicht auf jedem Windows-Rechner (z. B. am Smartboard). Tipp: Am iPhone unter *Einstellungen → Kamera → Formate* „Maximale Kompatibilität“ wählen, bevor Sie filmen.
- **Bilder:** JPG oder PNG. HEIC wird übernommen, wenn das Gerät es anzeigen kann (iPadOS 17 und neuer); sonst erscheint ein Hinweis.
- Große Dateien machen Export und Import langsamer. Faustregel: Der ganze Rundgang sollte unter **25 MB** bleiben (siehe Abschnitt 8).

### Texte zum Beitrag
Kontoname, Beschreibung (Caption), Hashtags, beliebig viele Kommentare und die **Vorschau Antwort-Bot** (Beispiel-Kommentar und geplante Bot-Antwort, wird mit „noch nicht veröffentlicht“ gekennzeichnet). Alle Texte sind für die Schülerinnen markierbar.

### Gruppen
Unter **Gruppen**: Gruppen umbenennen, hinzufügen, entfernen und einer Station zuordnen (voreingestellt A1/A2 → TikTok, B1/B2 → Instagram, C1/C2 → Wartezimmer-TV).

### Allgemein
Titel, Startseiten-Text, Prüffragen für die Lösungsseite und **Passwort ändern**.

### Freigabe-Empfehlung
Im Raum-Formular unter „Musterlösung: Freigabe-Empfehlung“ legen Sie fest, welche Entscheidung (freigeben / erst nach Überarbeitung / nicht freigeben) mit welcher Begründung erwartet wird. Sie erscheint auf der Seite „Lösungen“.

---

## 6. Musterlösung anlegen

1. Editor → Raum auswählen → **„Musterlösung in diesem Raum bearbeiten“**.
2. Oben erscheint ein Hinweisbalken. Jetzt markieren Sie **genau wie die Schülerinnen** (Video anhalten und tippen, Bild antippen, Text auswählen).
3. Im Panel tragen Sie ein: erwartete Notiz, **Kategorie** (plus optional eine zweite, z. B. „vergleichend (auch irreführend)“), **Begründung**, **Entscheidung** (behalten / ändern / streichen) mit Ergänzung, **Kürzel** (z. B. T3) und eine kurze Beschreibung der Stelle für die Auswertung.
4. Vorhandene Musterlösungs-Pins antippen = bearbeiten, ziehen = verschieben.
5. **„Bearbeitung beenden“** im Hinweisbalken.

Die Musterlösung des Beispiel-Rundgangs (T1–T9, I1–I6, W1–W6) ist bereits angelegt. Wenn Sie ein Bild oder Video ersetzen, prüfen Sie bitte, ob die Pins noch an der richtigen Stelle sitzen.

---

## 7. Den Rundgang auf die iPads bringen

### Variante A (empfohlen): über die Webseite
1. Rundgang am Mac fertig bearbeiten.
2. Editor → **Export, Import, Daten** → **„Rundgang exportieren (.zip)“**. Die Datei landet in „Downloads“.
3. Die Datei in **`rundgang.zip`** umbenennen und **zusammen mit der App** veröffentlichen (Abschnitt 8).
4. Jedes iPad öffnet einmal die Web-Adresse. Die App lädt `rundgang.zip` beim ersten Start **automatisch**.
5. Wenn Sie später eine neue `rundgang.zip` hochladen, erscheint auf der Startseite der Hinweis **„Neue Fassung des Rundgangs verfügbar – Jetzt laden“**. Markierungen der Gruppen bleiben dabei erhalten.

### Variante B: ZIP-Datei direkt übertragen
1. Rundgang exportieren (wie oben).
2. Datei per **AirDrop** oder über die Schulcloud auf das iPad bringen.
3. Am iPad: als Lehrkraft anmelden → Editor → **Export, Import, Daten** → **„ZIP-Datei wählen“** → **Importieren**.

---

## 8. Veröffentlichen über GitHub Pages – Schritt für Schritt

GitHub Pages ist kostenlos und braucht keine Programmierkenntnisse. Alles geht im Browser.

**A. Konto anlegen (einmalig)**
1. <https://github.com> öffnen → **Sign up** → mit Ihrer dienstlichen E-Mail-Adresse registrieren.
2. Benutzernamen gut überlegen – er steht später in der Web-Adresse (z. B. `frau-muster.github.io`).

**B. Ablage („Repository“) anlegen**
1. Oben rechts **+** → **New repository**.
2. Name: z. B. `praxisrundgang`.
3. **Public** auswählen (für kostenlose GitHub Pages nötig – der Inhalt ist dann für alle mit dem Link sichtbar; die Inhalte sind fiktiv).
4. Haken bei **„Add a README file“** setzen → **Create repository**.

**C. Dateien hochladen**
1. Im Repository auf **Add file → Upload files**.
2. Öffnen Sie im Finder den Ordner `virtuelle-praxis` und ziehen Sie **den Inhalt** des Ordners (nicht den Ordner selbst) in das Browserfenster: `index.html`, `sw.js`, `manifest.webmanifest`, `favicon.ico`, die Ordner `css`, `js`, `icons` – und Ihre **`rundgang.zip`**.
   (`Starten.command` und `README.md` dürfen mit, stören aber nicht.)
3. Unten auf **Commit changes** klicken.

> Größenbeschränkung: Über den Browser darf **jede Datei höchstens 25 MB** groß sein. Ist Ihre `rundgang.zip` größer, verkleinern Sie die Videos oder nutzen Sie das kostenlose Programm **GitHub Desktop** (dort bis 100 MB pro Datei).

**D. Seite einschalten**
1. Im Repository **Settings** → links **Pages**.
2. Unter *Build and deployment* → *Source*: **Deploy from a branch**.
3. *Branch*: **main**, Ordner **/ (root)** → **Save**.
4. Nach 1–2 Minuten erscheint oben die Adresse, z. B. `https://frau-muster.github.io/praxisrundgang/`.
5. Diese Adresse als **Link/QR-Code in die Taskcard** legen.

**E. Später aktualisieren**
- Neuer Rundgang: neue `rundgang.zip` exportieren, umbenennen, wieder über **Add file → Upload files** hochladen (gleicher Name überschreibt die alte Datei) → *Commit changes*.
- Falls einmal die **App selbst** geändert wird: In `sw.js` die Versionsnummer in `praxisrundgang-v2` erhöhen (z. B. `-v3`), damit die iPads den neuen Stand holen.

---

## 9. Checkliste vor der Stunde

- [ ] Jedes iPad öffnet die Adresse **einmal bei gutem WLAN** (am besten am Vortag). Danach läuft die App auch bei schlechtem WLAN.
- [ ] Auf jedem iPad einmal in jeden Raum gehen und prüfen, ob Videos/Bilder erscheinen.
- [ ] Optional in Safari: **Teilen → Zum Home-Bildschirm**. Achtung: Die Home-Bildschirm-App hat einen **eigenen Speicher**. Die Gruppe sollte dann immer über dasselbe Symbol arbeiten (nicht mal Safari-Tab, mal Home-Bildschirm).
- [ ] Phase steht auf **Erarbeitung 1**.
- [ ] Alte Markierungen löschen: Editor → *Export, Import, Daten* → **„Alle Schülerdaten auf diesem Gerät löschen“** (oder pro Gruppe auf der Ergebnisseite).
- [ ] Notfallversion M8.3a–c ausgedruckt bereithalten.

---

## 10. Ergebnisse einsammeln und auswerten

1. Jede Gruppe tippt auf der Ergebnisseite **„Als Datei speichern“** oder **„Teilen (z. B. AirDrop)“** und schickt Ihnen die Datei (`ergebnis-gruppe-B1-….json`). Den Screenshot für die Taskcard machen die Schülerinnen zusätzlich.
2. Auf Ihrem Gerät (Mac am Smartboard oder Lehrer-iPad): als Lehrkraft anmelden → **Auswertung** → **„Ergebnisdateien importieren“** (mehrere Dateien auf einmal möglich).
3. Station auswählen: Die Tabelle zeigt für jede Stelle der Musterlösung, ob jede Gruppe sie gefunden hat, ob die Kategorie passt, welche **zusätzlichen** Stellen markiert wurden und die **Freigabeentscheidungen**.
   - *Kategorie passt* (grün) · *andere Kategorie* (orange) · *noch nicht eingeordnet* (grau) · *nicht markiert* (rot) · bei erlaubten Stellen *nicht markiert – in Ordnung*.
4. **„Auf dem Entwurf zeigen“** öffnet die Station mit den Pins dieser Gruppe und (bei „Musterlösung an“) den Musterlösungs-Pins darüber – ideal für die Besprechung am Smartboard.
5. **„Ergebnisübersicht“** zeigt die Übersicht der Gruppe mit dem Vergleich zur Musterlösung.

---

## 11. Wichtige Hinweise zu Speicher und Datenschutz

- Alle Daten liegen **nur im Browser des jeweiligen Geräts** (IndexedDB). Es wird nichts ins Internet übertragen.
- Safari kann Daten von Webseiten löschen, die **längere Zeit (ca. 7 Tage) nicht geöffnet** wurden, oder wenn das iPad sehr wenig Speicher hat. Deshalb: Rundgang als ZIP aufbewahren und kurz vor der Stunde öffnen. Mit `rundgang.zip` auf der Webseite lädt sich der Rundgang im Zweifel einfach neu.
- Im **privaten Surfen** kann der Browser das Speichern verweigern; dann zeigt die App einen Warnbalken.
- Editor → *Speicher* zeigt, wie viel Platz belegt ist.

---

## 12. Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| Nach Doppelklick auf `index.html` bleibt die Seite leer | Über `Starten.command` oder die GitHub-Adresse öffnen (Abschnitt 2). |
| Video bleibt schwarz oder spielt nicht | Video als MP4 (H.264) speichern und neu hochladen. |
| Bild wird beim Hochladen abgelehnt | Als JPG/PNG speichern (z. B. in der Fotos-App „Exportieren“). |
| „Der Speicher dieses Geräts ist voll“ | Videos verkleinern, nicht benötigte Räume/Medien löschen. |
| Import meldet „keine tour.json gefunden“ | Nur ZIP-Dateien verwenden, die mit „Rundgang exportieren“ erstellt wurden. |
| Seite bleibt bei „wird geladen“ hängen | Die Seite repariert sich nach einigen Sekunden selbst (Offline-Speicher wird geleert, Markierungen bleiben erhalten). Hilft das nicht: Internetverbindung prüfen und „Seite neu laden“ antippen. Notfalls in den iPad-Einstellungen unter Safari → Erweitert → Website-Daten die Daten von „github.io“ löschen (dann sind allerdings auch die Markierungen weg – vorher „Sicherung speichern“). |
| iPads zeigen nach einer Änderung noch den alten Rundgang | Startseite öffnen → „Jetzt laden“; oder Editor → „rundgang.zip jetzt laden“. |
| Passwort vergessen | In einem frischen Browser (z. B. privates Fenster am Mac) die Adresse öffnen – dort gilt der Beispiel-Rundgang mit `eucken`. Anmelden, im Editor Ihren exportierten Rundgang importieren und, **ohne sich abzumelden**, unter „Allgemein“ ein neues Passwort setzen. Danach neu exportieren. |

---

### Technischer Aufbau (für Interessierte)
Statische Web-App ohne Build-Schritt: HTML, CSS und JavaScript-Module (`js/`). `store.js` (Datenmodell), `db.js` (IndexedDB), `station.js` (Player, Pins, Textmarkierung), `sheet.js` (Eingabe-Panel), `pages.js` (Start, Grundriss, Ergebnis), `editor.js`, `teacher.js` (Auswertung und Abgleich), `io.js` und `zip.js` (Export/Import ohne Fremdbibliotheken), `sample.js` (Beispiel-Rundgang), `sw.js` (Offline-Betrieb).
