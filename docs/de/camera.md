---
title: Kamera einrichten
description: Eine ESP32-CAM für meter-reader vorbereiten: Hardware, Montage, Blitz und Snapshot-URL mit ESPHome über Home Assistant, Tasmota oder AI-on-the-edge.
order: 30
slug: kamera
section: Einrichtung
---

meter-reader braucht von der Kamera nur eines: eine URL, die bei jedem Aufruf ein aktuelles JPEG liefert. Die Kamera gehört nicht zum Container, du richtest sie einmal selbst ein. Diese Seite zeigt den Weg mit einer ESP32-CAM, der günstigsten und am weitesten verbreiteten Lösung. Jede andere Kamera mit Snapshot-URL funktioniert genauso, etwa eine IP-Kamera oder eine Kamera in Home Assistant über einen Proxy.

## Hardware

- **ESP32-CAM (AI-Thinker)** mit OV2640-Kamera und PSRAM. Für die ersten Flashvorgänge brauchst du einen USB-Seriell-Adapter oder das passende Programmier-Board (ESP32-CAM-MB).
- **Netzteil mit 5 V und mindestens 2 A**, dazu ein kurzes, nicht zu dünnes Kabel. Die meisten Abstürze einer ESP32-CAM sind Brownouts: Beim Einschalten des Blitzes oder beim WLAN-Senden bricht die Spannung kurz ein.
- **Halterung**, die die Kamera fest und senkrecht über dem Zählwerk hält, gedruckt oder gebastelt. Die Kamera darf sich zwischen zwei Bildern nicht bewegen.
- Optional eine **externe Antenne**, wenn der Zähler im Keller hängt und das WLAN schwach ist.

### Montage

- Abstand so wählen, dass das Zählwerk etwa ein Drittel bis die Hälfte der Bildbreite füllt. Bei 1600×1200 Pixeln sollte eine Ziffer mindestens 40 Pixel breit sein.
- Das Objektiv der OV2640 lässt sich drehen. Für kurze Abstände drehst du es etwas heraus, bis die Ziffern scharf sind. Vorher den Kleber am Gewinde vorsichtig lösen.
- Die Kamera möglichst gerade über dem Zählwerk ausrichten. Eine leichte Neigung korrigiert die Feindrehung in [Bild und Bereiche](regions.md), eine starke Schräge nicht.
- Spiegelt der Blitz auf der Abdeckung, hilft diffuses Licht: Butterbrotpapier oder mattes Klebeband vor der LED, oder die Kamera ein paar Grad schräg stellen.

## Weg 1: ESPHome über Home Assistant

Das ist der empfohlene Weg. ESPHome schaltet den Blitz selbst für jedes Bild ein, und du verwaltest das Gerät im Dashboard von Home Assistant.

### Gerät anlegen

1. In Home Assistant das Add-on **ESPHome Device Builder** installieren und starten.
2. **New Device** wählen, einen Namen vergeben, etwa `zaehler-kamera`, und als Typ ESP32 angeben.
3. Die erste Installation geht per USB: ESP32-CAM mit dem Adapter verbinden, im Device Builder **Install** und **Plug into this computer** wählen. Beim AI-Thinker-Board muss dafür GPIO0 beim Einschalten auf GND liegen; das Programmier-Board erledigt das mit seinem Knopf.
4. Alle weiteren Updates laufen per WLAN (OTA).

### Konfiguration

Ersetze die YAML des Geräts durch diese Vorlage und passe Name und WLAN an:

```yaml
esphome:
  name: zaehler-kamera

esp32:
  board: esp32cam

psram:

logger:

api:

ota:
  - platform: esphome

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password

i2c:
  - id: camera_i2c
    sda: GPIO26
    scl: GPIO27

# Blitz-LED der AI-Thinker-Platine
output:
  - platform: ledc
    id: flash_led
    pin: GPIO4
    frequency: 5kHz

esp32_camera:
  name: Zählerkamera
  external_clock:
    pin: GPIO0
    frequency: 20MHz
  i2c_id: camera_i2c
  data_pins: [GPIO5, GPIO18, GPIO19, GPIO21, GPIO36, GPIO39, GPIO34, GPIO35]
  vsync_pin: GPIO25
  href_pin: GPIO23
  pixel_clock_pin: GPIO22
  power_down_pin: GPIO32
  resolution: 1600x1200
  jpeg_quality: 10
  idle_framerate: 0 fps
  # Blitz nur für ein einzelnes Bild, mit Zeit für die Belichtung
  capture_delay: 2s
  on_capture_start:
    - output.set_level:
        id: flash_led
        level: 50%
  on_capture_end:
    - output.turn_off: flash_led

esp32_camera_web_server:
  - port: 8081
    mode: snapshot
```

Die Snapshot-URL für meter-reader ist dann `http://<ip-der-kamera>:8081/`.

> [!NOTE]
> `capture_delay`, `on_capture_start` und `on_capture_end` gibt es erst in neueren ESPHome-Versionen. Meldet der Device Builder sie als unbekannt, aktualisiere das Add-on. Bei älteren Versionen kannst du die Blitz-LED als `light` anlegen und dauerhaft leicht einschalten, das ist aber schlechter für die LED.

Tipps zur Konfiguration:

- **Blitzhelligkeit**: 50 % reichen meist. Volle Leistung macht die LED heiß und verstärkt Spiegelungen.
- **Belichtung**: Ist der Blitz das einzige Licht, liefert `aec_mode: manual` mit einem festen `aec_value` gleichmäßigere Bilder als die Automatik. Probier Werte zwischen 200 und 600.
- **Auflösung**: 1600×1200 gibt die meisten Pixel je Ziffer. Startet die Kamera damit nicht, fehlt PSRAM oder Strom.
- **Drehen und Spiegeln** stellst du in meter-reader ein. `vertical_flip` und `horizontal_mirror` in ESPHome gehen auch, nötig sind sie nicht.

Home Assistant findet die Kamera nach dem Flashen von selbst und legt eine Kamera-Entität an. meter-reader braucht sie nicht, sie schadet aber auch nicht.

## Weg 2: Tasmota

Tasmota hat für die ESP32-CAM eine eigene Webcam-Firmware (`tasmota32-webcam`).

1. Die Firmware über den [Tasmota Web Installer](https://tasmota.github.io/install/) aufspielen und dabei die Webcam-Variante wählen.
2. Das Gerät ins WLAN bringen und unter **Configuration** das Modul oder Template für die AI-Thinker-Platine wählen.
3. Auflösung und Ausrichtung in der Konsole setzen, etwa `WcResolution 13` für 1280×720 oder höhere Werte, falls deine Version sie kennt. `WcFlip 1` und `WcMirror 1` drehen das Bild.
4. Die Snapshot-URL ist meist `http://<ip-der-kamera>/snapshot.jpg`, der Stream läuft auf Port 81. Prüf die Adresse im Browser, je nach Version weicht sie ab.

> [!WARNING]
> Tasmota schaltet den Blitz nicht von selbst für ein Bild ein. Ohne Blitz brauchst du anderes, gleichmäßiges Licht am Zähler, oder du nimmst ESPHome.

## Weg 3: Gerät mit AI-on-the-edge

Läuft auf der ESP32-CAM schon [AI-on-the-edge](https://github.com/jomjol/AI-on-the-edge-device), kann sie die Bilder für meter-reader liefern, etwa zum Vergleich während des Umstiegs. Die Firmware bietet ein Bild mit Blitz unter `http://<ip-der-kamera>/capture_with_flashlight`. Die Erkennung auf dem Gerät brauchst du dann nicht mehr.

## URL prüfen

Bevor du den Zähler in meter-reader anlegst, prüfst du die URL vom Docker-Host aus:

```bash
curl -o test.jpg http://192.168.1.50:8081/
```

Das Bild sollte scharf sein, die Ziffern gut ausgeleuchtet und ohne helle Flecken. Gib der Kamera im Router eine feste IP-Adresse, damit die URL gleich bleibt.

> [!TIP]
> Startet die Kamera oft neu oder liefert sie Fehler, denk zuerst an die Hardware: Netzteil, Kabel und WLAN-Empfang. Im Log von ESPHome steht bei einem Spannungseinbruch `Brownout detector was triggered`.
