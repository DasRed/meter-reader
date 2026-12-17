---
title: Installation
description: meter-reader als Docker-Container starten, per docker run oder Compose, mit Config-Ordner als Volume, Port, Health-Check und optionaler Anmeldung.
order: 10
slug: installation
section: Einrichtung
---

## Image

Das Image liegt in der GitHub Container Registry, für `linux/amd64` und `linux/arm64`:

```text
ghcr.io/dasred/meter-reader
```

Verfügbare Tags: `latest`, `<major>` (z. B. `1`), `<major>.<minor>` und die volle Version. Für dauerhafte Installationen nimmst du am besten den Major-Tag.

## Voraussetzungen

- Eine Kamera, die ein JPEG per HTTP liefert, etwa eine ESP32-CAM mit ESPHome. Wie das geht, steht unter [Kamera einrichten](camera.md).
- Für Home Assistant ein MQTT-Broker, etwa das Mosquitto-Add-on, mit der MQTT-Integration in Home Assistant.
- Beim ersten Start Zugriff auf GitHub, damit die Modelle geladen werden können.

## Schnellstart

```bash
docker run -d --name meter-reader \
  -p 40190:40190 \
  -v ./config:/var/www/config \
  ghcr.io/dasred/meter-reader:1
```

Dann `http://localhost:40190` öffnen. Beim ersten Aufruf führt dich ein Assistent durch MQTT, Speicher, Modelle und Zeitplan, siehe [Konfiguration](configuration.md#einrichtungsassistent). Danach legst du den ersten Zähler an, siehe [Zähler einrichten](meters.md).

Prüfen, ob der Server läuft:

```bash
curl http://localhost:40190/api/health
```

Antwort: `{"healthy":true,"mqtt":false,"version":"1.0.0"}`. `mqtt` zeigt, ob die Verbindung zum Broker steht.

## Docker Compose

```yaml
services:
  meter-reader:
    image: ghcr.io/dasred/meter-reader:1
    container_name: meter-reader
    restart: unless-stopped
    ports:
      - '40190:40190'
    volumes:
      - ./config:/var/www/config
    environment:
      METER_READER_AUTH_PASSWORD: ${METER_READER_AUTH_PASSWORD}
      TZ: Europe/Berlin
```

Das Passwort gehört in eine `.env`-Datei neben der `compose.yaml`, nicht in die Datei selbst.

> [!IMPORTANT]
> Ohne `METER_READER_AUTH_PASSWORD` ist die Weboberfläche ohne Anmeldung erreichbar. Das ist nur in einem vertrauenswürdigen Netz in Ordnung. Von außen gehört sie hinter einen Reverse Proxy mit TLS.

## Config-Ordner

Alles, was du in der Weboberfläche einstellst, landet im gemounteten Ordner:

| Pfad                    | Inhalt                                                       |
|-------------------------|--------------------------------------------------------------|
| `settings.yaml`         | Einstellungen: Zähler, Modelle, MQTT, Speicher und Zeitplan  |
| `settings.default.yaml` | Standardwerte mit Beschreibung, nur zum Nachschlagen         |
| `meter-reader.sqlite`   | Verlauf der Ablesungen und letzter Wert je Zähler            |
| `models/`               | heruntergeladene TFLite-Modelle                              |
| `references/`           | Ausschnitte der Referenzmarken je Zähler                     |
| `images/`               | Roh- und bearbeitete Bilder der letzten Ablesungen           |

Für ein Backup reicht dieser Ordner. Passwörter für Kamera und Broker stehen im Klartext in `settings.yaml`, schütze den Ordner entsprechend.

## Ports und Endpunkte

| Pfad                                   | Beschreibung                                         |
|----------------------------------------|------------------------------------------------------|
| `/`                                    | Weboberfläche                                        |
| `/api/health`                          | Health-Check, ohne Anmeldung                         |
| `/api/meters/<id>/snapshot?refresh=1`  | aktuelles Kamerabild eines Zählers                   |

Der Container lauscht auf Port `40190`.
