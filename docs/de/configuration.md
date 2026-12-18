---
title: Konfiguration
description: Umgebungsvariablen und Einstellungsdatei von meter-reader: settings.yaml, settings.default.yaml, Zeitplan, MQTT, Speicher und Modellversionen.
order: 20
slug: konfiguration
section: Einrichtung
---

meter-reader hat zwei Ebenen. Per Umgebungsvariable kommt nur, was vor dem ersten Aufruf feststehen muss, etwa der Config-Ordner und die Anmeldung. Alles andere stellst du in der Weboberfläche ein; es landet in `settings.yaml` im Config-Ordner.

## Umgebungsvariablen

| Name                                    | Standard                                | Beschreibung                                                                              |
|-----------------------------------------|-----------------------------------------|-------------------------------------------------------------------------------------------|
| `METER_READER_CONFIG_PATH`              | `./config` (im Image `/var/www/config`) | Ordner für Einstellungen, Verlauf, Modelle und Bilder                                     |
| `METER_READER_AUTH_PASSWORD`            | leer                                    | Passwort für HTTP Basic Auth der Weboberfläche; leer bedeutet ohne Anmeldung              |
| `METER_READER_AUTH_USERNAME`            | `admin`                                 | Benutzername für die Anmeldung                                                            |
| `METER_READER_LOG_LEVEL`                | `info`                                  | `debug`, `info`, `warn` oder `error`                                                      |
| `METER_READER_MODELS_DOWNLOAD_ON_START` | `true`                                  | Fehlende Modelle beim Start laden                                                         |
| `METER_READER_GITHUB_TOKEN`             | leer                                    | Token für die GitHub-API, hebt das Limit von 60 Anfragen pro Stunde; braucht keine Rechte |
| `PORT`                                  | `40190`                                 | Port des HTTP-Servers                                                                     |
| `TZ`                                    | `UTC`                                   | Zeitzone für Protokoll und Anzeige im Container                                           |

## Einrichtungsassistent

Gibt es im Config-Ordner noch keine `settings.yaml`, führt jede Seite zum Einrichtungsassistenten. Er fragt in fünf Schritten ab:

1. **Willkommen**: was eingerichtet wird und wo die Datei landet.
2. **Home Assistant**: MQTT-Broker, Benutzer, Passwort und Discovery. **Verbindung testen** verbindet sich einmal mit dem Broker und sendet nichts. Bleibt der Broker leer, bleibt MQTT aus.
3. **Speicher**: wie lange Ablesungen und wie viele Bilder aufbewahrt werden.
4. **Modelle**: automatische Updates, Prüfintervall und wie viele ältere Versionen erhalten bleiben.
5. **Start**: ob die Zähler im Intervall gelesen werden.

Mit **Einrichtung abschließen** schreibt meter-reader die `settings.yaml` und führt dich zum ersten Zähler. Zeitplan und MQTT sind bis dahin aus.

Auf der Seite **System** startest du den Assistenten mit **Einrichtungsassistent erneut starten** noch einmal. Er zeigt dann die aktuellen Einstellungen, **Abbrechen** führt ohne Änderung zurück. Zähler, Ablesungen und Bilder bleiben unverändert.

## Einstellungsdatei

Die Weboberfläche schreibt alle Einstellungen nach `settings.yaml`. Du kannst die Datei auch von Hand bearbeiten; Kommentare bleiben beim Speichern erhalten. Nach einer Änderung von Hand startest du den Container neu.

Jeder Wert, der in `settings.yaml` fehlt, kommt aus `settings.default.yaml`. Diese Datei gehört zur App und beschreibt alle Werte mit Kommentaren. Beim ersten Speichern entsteht `settings.yaml` als Kopie davon, die Beschreibungen hast du also direkt in deiner Datei.

Eine kleine `settings.yaml` reicht also, etwa:

```yaml
general:
  schedulerEnabled: true
mqtt:
  enabled: true
  url: mqtt://homeassistant.local:1883
  username: meter-reader
  password: geheim
meters:
  - id: wasser
    name: Wasserzähler
    kind: water
    source:
      url: http://192.168.1.50:8081/
```

### Bereiche der Datei

| Bereich         | Inhalt                                                                                          | In der Oberfläche |
|-----------------|-------------------------------------------------------------------------------------------------|-------------------|
| `general`       | Zeitplan (`schedulerEnabled`), Aufbewahrung der Ablesungen und Bilder                           | System            |
| `mqtt`          | Broker, Anmeldung, Client-ID, Topics und Discovery                                              | Home Assistant    |
| `models`        | Repository, Prüfintervall, automatische Updates, ältere Versionen und die gewählte Datei je Typ | Modelle           |
| `kinds`         | Einheit, Icon, Geräteklasse und größte Änderung je Zählerart                                    | nur in der Datei  |
| `meterDefaults` | Vorlage für jeden Zähler; `value` und `plausibility` gelten für jedes Zählwerk                  | nur in der Datei  |
| `meters`        | die Zähler mit Kamera, Bild, Bereichen, Erkennung, Zählwerken (`registers`) und Home Assistant  | Zähler            |

### Allgemein

| Schlüssel                  | Standard | Beschreibung                                                                                                 |
|----------------------------|----------|--------------------------------------------------------------------------------------------------------------|
| `general.schedulerEnabled` | `false`  | Zähler im Intervall lesen; aus liest nur auf Anforderung, per Knopf oder MQTT. Der Assistent schaltet es ein |
| `general.imagesKept`       | `100`    | Bilder je Zähler; ist die Zahl erreicht, wird das älteste gelöscht. `0` speichert keine Bilder               |

### MQTT

| Schlüssel               | Standard               | Beschreibung                                                            |
|-------------------------|------------------------|-------------------------------------------------------------------------|
| `mqtt.enabled`          | `false`                | Mit dem Broker verbinden                                                |
| `mqtt.url`              | leer                   | `mqtt://host:1883` oder `mqtts://host:8883`                             |
| `mqtt.username`         | leer                   | Benutzer am Broker                                                      |
| `mqtt.password`         | leer                   | Passwort, steht im Klartext in der Datei                                |
| `mqtt.clientId`         | `meter-reader`         | muss am Broker eindeutig sein                                           |
| `mqtt.baseTopic`        | `meter-reader`         | darunter liegen Werte, Status und Befehle                               |
| `mqtt.discoveryEnabled` | `true`                 | Entitäten in Home Assistant anlegen                                     |
| `mqtt.discoveryPrefix`  | `homeassistant`        | Präfix der Discovery-Topics                                             |
| `mqtt.statusTopic`      | `homeassistant/status` | meldet Home Assistant hier `online`, wird die Discovery erneut gesendet |
| `mqtt.retain`           | `true`                 | der Broker hält den letzten Zustand bereit                              |

### Modelle

| Schlüssel                   | Standard                       | Beschreibung                                                             |
|-----------------------------|--------------------------------|--------------------------------------------------------------------------|
| `models.repository`         | `jomjol/AI-on-the-edge-device` | GitHub-Repository der Modelle                                            |
| `models.branch`             | `main`                         | Branch im Repository                                                     |
| `models.path`               | `sd-card/config`               | Ordner mit den `.tflite`-Dateien                                         |
| `models.checkIntervalHours` | `24`                           | Stunden zwischen zwei Prüfungen auf neue Versionen                       |
| `models.autoUpdate`         | `false`                        | neuere Versionen selbst installieren                                     |
| `models.keepVersions`       | `2`                            | ältere Versionen je Typ, die auf der Platte bleiben; `0` löscht sie      |
| `models.selections.<typ>`   | siehe Datei                    | `source` (`catalog` oder `url`), `file`, `url` und `pinned` je Modelltyp |

Die Werte eines Zählers sind in `meterDefaults` von `settings.default.yaml` einzeln beschrieben; in der Oberfläche findest du sie unter [Zähler einrichten](meters.md).

## Speicher und Aufbewahrung

Bilder und Ablesungen rotieren, es wächst nichts unbegrenzt:

- Jede Ablesung speichert das Kamerabild und das bearbeitete Bild unter `images/<zähler>/`. Sind mehr als `general.imagesKept` vorhanden, wird das älteste Paar gelöscht. Das stellst du im Assistenten und auf der Seite System ein.
- Ablesungen, die älter als `historyDays` des Zählers sind, werden einmal pro Stunde aus der Datenbank gelöscht, zusammen mit ihren Bildern. Standard sind 30 Tage, erlaubt sind 3 bis 365. Das stellst du je Zähler in seinen Einstellungen unter **Allgemein** ein.

## Datenbank

`meter-reader.sqlite` ist eine SQLite-Datenbank, die in Node.js eingebaut ist. Sie enthält, was sich bei jeder Ablesung ändert und deshalb nicht in die Einstellungsdatei gehört:

- den Verlauf: Zeit, Status, Wert, erkannter Text, Rate, Fehler und Ergebnis jedes Bereichs,
- den letzten anerkannten Wert je Zähler, den die Plausibilitätsprüfung als Vergleich braucht,
- die zuletzt gesendeten Discovery-Topics, damit gelöschte Entitäten in Home Assistant verschwinden.

Ohne die Datenbank fehlen Verlauf und Vergleichswert. Die erste Ablesung danach gilt wieder als Startwert.

## Hinter einem Reverse Proxy

meter-reader braucht keinen eigenen Pfad und keine besonderen Header. Leite einfach eine Domain auf Port `40190` weiter, etwa mit dem Nginx Proxy Manager, und setz `METER_READER_AUTH_PASSWORD`, wenn die Oberfläche außerhalb deines Netzes erreichbar ist.
