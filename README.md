# R.A.G.E. Hub

Inoffizielles Cockpit für Star Citizen auf einem Android-Tablet, Handy oder im Browser am PC. Kostenlos, ohne Werbung, Oberfläche auf Deutsch.

> This project is unofficial and independent. It is neither endorsed nor supported by Roberts Space Industries or Cloud Imperium Games.

![Design Visier](bilder/visier.jpg)

> **Noch in der Entwicklung:** R.A.G.E. Hub kann Fehler enthalten. Du nutzt es auf eigene Verantwortung, siehe [Haftung](#haftung).

## Was es kann

- **Cockpit:** Tempo, Höhe, Bodenabstand, Schilde, Hülle, Tanks und Tasten für alles, was das Spiel freigibt
- **Person:** Puls, Gesundheit, Essen, Trinken, Emotes
- **Navigation:** Kompass, Karte und Merker, mit dem Spielbefehl `/showlocation`
- **Arbeit und Handel:** Aufträge, Baupläne, Bergbau, Salvage, Raffinerie, Handelsfahrten
- **Hangar:** eigene Schiffe, auch aus der `shiplist.json` von Hangar XPLOR
- **Konfiguration:** Steckplätze jedes Schiffs, passende Teile, Vergleich in Prozent, Händler und Preise
- **Logbuch und Flugbuch:** Spielzeit, Aufträge, Käufe, Flugzeit, Strecke und Verbrauch je Schiff, auch als Tabelle für Excel
- **Anzeige im Spiel:** Kompass, Ziel, Quantenflug und Reserven über Star Citizen, ab Werk aus
- **Merker teilen:** als Code, als Text oder auf Knopfdruck in deinen eigenen Discord-Kanal
- **Merker aus Discord:** alle Merker aus eurem Kanal als Liste, mit einem Tipp ansteuern oder übernehmen
- Vier Designs, vier Farben, Größe von 50 bis 150 %

Was neu ist, steht in [ÄNDERUNGEN.md](ÄNDERUNGEN.md).

| Legendär | Reaktor |
|---|---|
| ![Design Legendär](bilder/legendaer.jpg) | ![Design Reaktor](bilder/reaktor.jpg) |
| **Werft** | **Person** |
| ![Design Werft](bilder/werft.jpg) | ![Seite Person](bilder/person.jpg) |
| **Handel** | **Hangar** |
| ![Seite Handel](bilder/handel.jpg) | ![Seite Hangar](bilder/hangar.jpg) |
| **Konfiguration** | **Logbuch** |
| ![Seite Konfiguration](bilder/konfiguration.jpg) | ![Seite Logbuch](bilder/logbuch.jpg) |

Alle Bilder zeigen den Testmodus mit erfundenen Schiffs- und Personendaten.

## Was du brauchst

- Windows-PC mit Star Citizen (gebaut für Alpha 5.0.0)
- [Node.js](https://nodejs.org), entwickelt mit Version 26. Weitere Pakete sind nicht nötig
- Für Tablet oder Handy: Android mit aktuellem Browser, USB-Kabel und die [Android Platform Tools](https://developer.android.com/tools/releases/platform-tools) (`adb`)

iPhone und iPad gehen nicht, sie kennen kein `adb`.

## Einrichten

1. Diesen Ordner auf den PC legen.
2. `Spieldaten laden.cmd` einmal starten. Das lädt Karte, Bergbau-Daten, Rezepte, Schiffe und Preise aus dem Internet, allein die Schiffsdaten sind etwa 67 MB groß. Nach einem Spiel-Update wiederholen. Ohne diesen Schritt fehlen Karte, Bergbau, Rezepte, Handel und Konfiguration.
3. `R.A.G.E. Hub starten.cmd` starten. Das schwarze Fenster bleibt offen.
4. Im Spiel unter **Optionen > Comms, FOIP, VR & Head Tracking** ganz unten **Game Telemetry** einschalten, für die Tasten auch **Game Telemetry Actions**.
5. Den Kennsatz aus dem Spiel kopieren und in R.A.G.E. Hub einfügen.

Nur ansehen, ohne Spiel: `R.A.G.E. Hub mit Testdaten.cmd`

### Tablet oder Handy verbinden

1. Den entpackten Ordner `platform-tools` neben diese Datei legen. Ein `adb` aus Android Studio oder dem Suchpfad wird auch gefunden.
2. Am Gerät USB-Debugging einschalten, Kabel anstecken und die Nachfrage für deinen PC erlauben.
3. Am Gerät im Browser `http://127.0.0.1:8795` öffnen.

Verbunden wird jedes Gerät am Kabel, das USB-Debugging für diesen PC erlaubt hat. Steck also nur eigene Geräte an. Geräte über WLAN werden nicht verbunden.

Das Spiel wird nicht gefunden? Dann vor dem Start die Umgebungsvariable `SC_ORDNER` auf den Ordner `StarCitizen/LIVE` setzen.

## Bekannte Einschränkung: Bodenfahrzeuge

Bei manchen Fahrzeugen schickt das Spiel keine Fahrzeugdaten. Tempo, Hülle und Tanks fehlen dann, und im Cockpit steht „Du steuerst gerade kein Schiff“. Die Tasten, zum Beispiel für Licht und Türen, funktionieren trotzdem (getestet im Anvil Spartan).

- **Ohne Daten:** Anvil Spartan (selbst gemessen), laut Meldungen anderer Nutzer auch RSI Ursa, Greycat MXC, Anvil Auxilia und Argo ATLS
- **Mit Daten:** laut Meldungen die Schwebebikes Aopoa Nox und Drake Dragonfly

Das liegt an der Schnittstelle des Spiels und ist beim SDK [als Fehler gemeldet](https://github.com/cig-oss/starcitizen-sdk/issues/21) (Stand 31.12.2026).

## Live-Pfeil: nur auf eigene Verantwortung

![Schalter für den Live-Pfeil](bilder/live-pfeil.jpg)

Der Live-Pfeil zeigt im freien All die Richtung zum Ziel. Er ist **ab Werk aus**. Zum Einschalten musst du unter „Mehr > Optionen“ bestätigen, dass du den Hinweis gelesen hast.

- **Was er tut:** Er liest am PC eine Ecke des Bildschirms ab, in der das Spiel nach `r_DisplayInfo 2` Position und Blickrichtung anzeigt. Er greift nicht auf das Spiel zu, drückt keine Tasten, speichert keine Bilder und schickt nichts ins Internet.
- **Was unklar ist:** Cloud Imperium Games hat sich bisher nicht dazu geäußert, ob das erlaubt ist (Stand 31.12.2026, [offene Frage beim SDK](https://github.com/cig-oss/starcitizen-sdk/issues/41)). Die [EULA](https://robertsspaceindustries.com/eula) verbietet nicht genehmigte Programme, die Informationen aus dem Spiel sammeln. Der Live-Pfeil kann darunter fallen, bis hin zu Folgen für dein Spielkonto.
- **Haftung:** Du nutzt ihn auf eigene Verantwortung. Die Entwickler übernehmen keine Haftung, soweit das Gesetz das zulässt.
- **Technik:** Er braucht das Spiel im Vollbild mit 1440 Zeilen Höhe, zum Beispiel 2560 × 1440.

Ohne ihn fehlen nur die Richtung im freien All, der Marker in der Landschaft und das Merken per Taste. Alles andere funktioniert.

## Anzeige im Spiel: nur auf eigene Verantwortung

![Probebilder der Anzeige im Spiel](bilder/anzeige-im-spiel.png)

Die Anzeige ist ein eigenes, durchsichtiges Fenster über Star Citizen. Sie ist **ab Werk aus**, zum Einschalten bestätigst du unter „Mehr > Optionen“ einen Hinweis.

- **Was sie zeigt:** Kompass und Ziel, Quantenflug mit Tempo und Restzeit, eine Zeile mit Leistung, Tageszeit und Reserven. Mit eingeschaltetem Live-Pfeil auch einen Marker am Ziel in der Landschaft.
- **Tasten:** Ziffernblock 0 merkt die Stelle und fragt nach einem Kommentar, dafür braucht es den Live-Pfeil. Ziffernblock 3 öffnet die Merker-Liste. Beides lässt sich ändern oder abschalten. Solange Star Citizen vorne ist, fragt R.A.G.E. Hub nur diese Tasten ab und drückt selbst keine.
- **Streams:** Überträgst du den ganzen Bildschirm, sehen Zuschauer dein Ziel und deine Merker. Abschalten geht in den Optionen.
- **Was unklar ist:** Uns ist keine Aussage von Cloud Imperium Games bekannt, ob solche Anzeigen erlaubt sind. Folgen für dein Spielkonto lassen sich nicht ausschließen.
- **Technik:** Star Citizen muss randlos im Vollbild laufen.
- **Stand:** Der Marker in der Landschaft ist neu und im Flug noch nicht ausgiebig getestet.

## Merker über Discord austauschen

Beides ist freiwillig und wird unter „Mehr > Optionen“ eingerichtet. Adresse und Schlüssel übernimmt R.A.G.E. Hub auf Knopfdruck aus der Zwischenablage am PC.

- **Teilen** braucht die Webhook-Adresse des Kanals. In Discord: Kanal bearbeiten > Integrationen > WebHooks.
- **Lesen** braucht zusätzlich den Schlüssel eines Discord-Bots, denn ein Webhook kann nur schreiben. Gelesen wird der Kanal, in den der Webhook schreibt.

**Du gehörst zu einer Gruppe?** Dann frag dort nach Webhook-Adresse und Bot-Schlüssel. In diesem Projekt stehen keine.

**Einen Bot selbst anlegen:**

1. Im [Discord-Entwicklerportal](https://discord.com/developers/applications) eine App erstellen.
2. Unter „Bot“ den Schalter „Message Content Intent“ einschalten und speichern.
3. „Token zurücksetzen“, kopieren und in den Optionen übernehmen.
4. Auf der Seite Merker über den Link „Bot einladen“ auf den Server holen. Dafür braucht man dort das Recht „Server verwalten“.
5. Ist der Kanal privat, den Bot dort unter „Berechtigungen“ hinzufügen, mit „Kanal ansehen“ und „Nachrichtenverlauf anzeigen“.

Webhook-Adresse und Bot-Schlüssel sind geheim wie Kennwörter. Mit dem Schlüssel lässt sich alles lesen, was der Bot auf dem Server sehen darf. Gib ihn nur Leuten, denen du vertraust, und lass den Bot nur in den einen Kanal. Ist er in falsche Hände geraten, setz ihn im Entwicklerportal zurück.

## Deine Daten

- Der Server läuft nur auf deinem PC und ist aus dem Netzwerk nicht erreichbar.
- Eigene Einträge liegen im Ordner `daten`. Der Kennsatz wird dort von Windows verschlüsselt gespeichert. Gib diesen Ordner nie weiter, `.gitignore` hält ihn aus Git heraus.
- Spieldaten aus der Schnittstelle verlassen deinen PC und das angesteckte Gerät nur, wenn du selbst etwas teilst.
- Ins Internet geht R.A.G.E. Hub beim Laden der Spieldaten und wenn du selbst Preise an UEX meldest oder einen Merker in Discord teilst. Solange eine Seite offen ist, gleicht es außerdem die Preise ab: Waren stündlich, Schiffsteile alle sechs Stunden. Eigene Daten werden dabei nicht mitgeschickt.
- Mit eingetragenem Bot holt R.A.G.E. Hub die Nachrichten des einen Kanals, jede Minute, solange die Seite Merker offen ist. Es behält nur die Merker mit Absendername und Uhrzeit und schreibt dabei nichts in den Kanal.
- Webhook-Adresse und Bot-Schlüssel für Discord gibst du selbst ein. Sie werden wie der Kennsatz verschlüsselt gespeichert und nie angezeigt.
- Logbuch und Flugbuch bleiben auf deinem PC. Tabellen landen im Ordner `Logbuch-Tabellen`, auch den hält `.gitignore` aus Git heraus.
- Jede Aktion im Spiel löst du selbst mit einem Tastendruck aus. Es gibt keine Automatik und keine Makros.

## Hilfe und Datenschutz

Fragen und Fehler bitte über die **Issues** dieses Projekts auf GitHub melden, auch Fragen zum Datenschutz. Schreib dort keine Kennwörter, Schlüssel oder den Kennsatz hinein, die Issues sind öffentlich.

## Prüfen

```
node pc/pruefung.js
```

## Haftung

R.A.G.E. Hub ist noch in der Entwicklung und kann Fehler enthalten. Anzeigen, Preise und Wege können falsch oder veraltet sein. Die Nutzung geschieht auf eigene Verantwortung. Die Entwickler haften nicht für Schäden und Folgeschäden, etwa Datenverlust, Verlust von Schiffen, Ladung oder Guthaben im Spiel oder Maßnahmen gegen dein Spielkonto, soweit das Gesetz das zulässt.

## Lizenz

Der eigene Code steht unter der [PolyForm Noncommercial License 1.0.0](LICENSE): nutzen, ändern und weitergeben ist erlaubt, aber nur nicht gewerblich. Für Teile aus dem Star Citizen SDK gilt die [Lizenz von CIG](lizenzen/Star-Citizen-SDK-LICENSE.txt). Alle Quellen und Rechte stehen in [HINWEISE.md](HINWEISE.md).

---

## English summary

R.A.G.E. Hub is a free, unofficial companion cockpit for Star Citizen. A small local Node.js server on your Windows PC talks to the game's official local telemetry service and shows the cockpit in a browser, or on an Android device over USB (`adb reverse`). The interface is in German.

**In development, no liability:** R.A.G.E. Hub may contain errors. You use it at your own risk. As far as the law allows, the developers are not liable for any damages, including consequential damages such as data loss, in-game losses or measures against your game account.

**Known limitation:** The game currently sends no vehicle data for some ground vehicles, so speed, hull and tanks are missing there. Buttons still work (tested in the Anvil Spartan).

**Live arrow (off by default, at your own risk):** This optional feature reads the on-screen `r_DisplayInfo 2` text to show the direction to your target. CIG has not said whether screen reading is allowed, and the EULA prohibits unauthorized software that collects information from the game. Using it may have consequences for your account. You enable it at your own risk, and the developers accept no liability to the extent permitted by law.

**In-game overlay (off by default, at your own risk):** An optional transparent window above the game shows compass, target, quantum travel and reserves. We know of no statement by CIG on whether such overlays are allowed.

**License:** Original code is under the [PolyForm Noncommercial License 1.0.0](LICENSE). Parts derived from the Star Citizen SDK remain under the [CIG licence](lizenzen/Star-Citizen-SDK-LICENSE.txt).
