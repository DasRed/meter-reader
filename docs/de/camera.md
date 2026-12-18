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
2. **New Device** wählen, einen Namen vergeben, etwa `zaehler-kamera`, und als Typ ESP32 angeben. Der Name muss zu `name` unter `substitutions` passen.
3. Die erste Installation geht per USB: ESP32-CAM mit dem Adapter verbinden, im Device Builder **Install** und **Plug into this computer** wählen. Beim AI-Thinker-Board muss dafür GPIO0 beim Einschalten auf GND liegen; das Programmier-Board erledigt das mit seinem Knopf.
4. Alle weiteren Updates laufen per WLAN (OTA).

### Konfiguration

Ersetze die YAML des Geräts durch diese Vorlage. Oben unter `substitutions` passt du Name, Auflösung, Bildqualität und Blitz an, unten musst du nichts ändern.

```yaml
# ESPHome-Konfiguration: ESP32-CAM (AI-Thinker) am Zähler.
# Liefert nur Fotos: Snapshot mit Blitz auf Port 8081, Live-Stream auf Port 8080.
# Die Auswertung macht meter-reader.

substitutions:
  name: zaehler-kamera
  friendly_name: Zähler-Kamera
  resolution: 1600x1200  # 800x600 reicht für große Ziffern und braucht weniger Speicher
  jpeg_quality: "6"      # 6 = beste Qualität, 63 = schlechteste
  capture_delay: 2s      # Wartezeit nach Blitz-an bis zum Bild
  flash_default: "27"    # Blitz-Helligkeit in %, 0 = aus

esphome:
  name: ${name}
  friendly_name: ${friendly_name}
  min_version: 2026.11.0 # capture_delay und on_capture_* nötig

esp32:
  board: esp32cam
  framework:
    type: esp-idf

# AI-Thinker hat 4 MB PSRAM (Quad). Die Kamera legt den Framebuffer dort ab.
psram:
  mode: quad
  speed: 40MHz           # konservativ, Stabilität vor Tempo

logger:
  level: INFO

api:
  encryption:
    key: !secret zaehler_kamera_api_key

ota:
  - platform: esphome
    encryption: {}       # nutzt denselben Schlüssel wie die API

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password
  power_save_mode: none  # kein Modem-Sleep, stabilere Verbindung
  # Feste IP ist für meter-reader praktisch. Alternativ DHCP-Reservierung im Router.
  # manual_ip:
  #   static_ip: 192.168.1.50
  #   gateway: 192.168.1.1
  #   subnet: 255.255.255.0
  #   dns1: 192.168.1.1
  ap:
    ssid: "${name} Fallback"
    password: !secret zaehler_kamera_ap_password

captive_portal:

# ---------------------------------------------------------------- Kamera
i2c:
  - id: camera_i2c
    sda: GPIO26
    scl: GPIO27
    scan: false

esp32_camera:
  id: cam
  name: Kamera
  i2c_id: camera_i2c
  external_clock:
    pin: GPIO0
    frequency: 20MHz
  data_pins: [GPIO5, GPIO18, GPIO19, GPIO21, GPIO36, GPIO39, GPIO34, GPIO35]
  vsync_pin: GPIO25
  href_pin: GPIO23
  pixel_clock_pin: GPIO22
  power_down_pin: GPIO32

  resolution: ${resolution}
  jpeg_quality: ${jpeg_quality}
  frame_buffer_count: 1
  frame_buffer_location: PSRAM
  max_framerate: 5 fps
  idle_framerate: 0.1 fps

  # Blitz nur für Einzelbilder (Snapshot-Port, Bild in Home Assistant): an,
  # warten bis die Belichtung sich eingeregelt hat, Bild aufnehmen, aus.
  capture_delay: ${capture_delay}
  on_capture_start:
    - if:
        condition:
          lambda: 'return id(flash_brightness).state > 0;'
        then:
          - light.turn_on:
              id: flash
              brightness: !lambda 'return id(flash_brightness).state / 100.0f;'
              transition_length: 0s
  on_capture_end:
    - light.turn_off:
        id: flash
        transition_length: 0s

esp32_camera_web_server:
  - port: 8080
    mode: stream         # Live-Bild zum Ausrichten (ohne Blitz)
  - port: 8081
    mode: snapshot       # Einzelbild mit Blitz, das holt meter-reader

# ---------------------------------------------------------------- Blitz-LED
output:
  - platform: ledc
    id: flash_output
    pin: GPIO4
    channel: 2           # Kanal 0/1 belegt die Kamera-Clock

light:
  - platform: monochromatic
    id: flash
    name: Blitz
    output: flash_output
    restore_mode: ALWAYS_OFF
    default_transition_length: 0s

number:
  - platform: template
    id: flash_brightness
    name: Blitz-Helligkeit Snapshot
    icon: mdi:flash
    entity_category: config
    unit_of_measurement: "%"
    min_value: 0
    max_value: 100
    step: 5
    initial_value: ${flash_default}
    restore_value: true
    optimistic: true

# Rote LED auf der Rückseite (GPIO33, invertiert) zeigt WLAN- und API-Probleme
status_led:
  pin:
    number: GPIO33
    inverted: true

# ---------------------------------------------------------------- Diagnose
# Hilft bei Instabilität: der Reset-Grund zeigt zum Beispiel einen Brownout direkt an.
debug:
  update_interval: 60s

text_sensor:
  - platform: debug
    reset_reason:
      name: Reset-Grund
  - platform: wifi_info
    ip_address:
      name: IP-Adresse

sensor:
  - platform: wifi_signal
    name: WLAN-Signal
    update_interval: 60s
  - platform: uptime
    name: Laufzeit
  - platform: debug
    free:
      name: Freier Heap
    block:
      name: Größter freier Block

button:
  - platform: restart
    name: Neustart
  - platform: safe_mode
    name: Neustart (Safe Mode)
```

Die Werte für `!secret` stehen in der `secrets.yaml` des Device Builders (oben rechts **Secrets**):

```yaml
wifi_ssid: "MeinWLAN"
wifi_password: "geheim"
zaehler_kamera_api_key: "…"      # 32 Byte Base64, zum Beispiel: openssl rand -base64 32
zaehler_kamera_ap_password: "mindestens8"
```

Legst du das Gerät neu im Device Builder an, erzeugt er den API-Schlüssel selbst und schreibt ihn in die YAML. Den kannst du übernehmen.

### Was die Konfiguration macht

- **Zwei Ports**: Auf `http://<ip-der-kamera>:8080/` läuft ein Live-Stream ohne Blitz. Den öffnest du im Browser, während du die Kamera ausrichtest und scharf stellst. Auf Port 8081 liefert jeder Aufruf ein Einzelbild mit Blitz. Das ist die URL für meter-reader: `http://<ip-der-kamera>:8081/`.
- **Blitz pro Bild**: `on_capture_start` schaltet die LED ein, `capture_delay` wartet, bis sich die Belichtung eingeregelt hat, `on_capture_end` schaltet sie wieder aus. Die LED leuchtet so nur ein paar Sekunden pro Ablesung und wird nicht heiß.
- **Blitz-Helligkeit ohne Neu-Flashen**: Die Entität **Blitz-Helligkeit Snapshot** erscheint in Home Assistant unter Konfiguration. Dort stellst du die Helligkeit in 5-%-Schritten ein, 0 schaltet den Blitz ab. Der Wert übersteht einen Neustart. `flash_default` ist nur der Startwert beim ersten Flashen.
- **PSRAM und Framebuffer**: Bei 1600×1200 passt ein Bild nicht in den internen Speicher. `frame_buffer_location: PSRAM` und ein einzelner Puffer halten die Kamera stabil. `speed: 40MHz` ist langsamer als möglich, aber zuverlässiger.
- **LEDC-Kanal 2**: Die Kamera belegt für ihren Takt die Kanäle 0 und 1. Ohne `channel: 2` flackert der Blitz oder das Bild bleibt schwarz.
- **WLAN**: `power_save_mode: none` hält die Verbindung wach, damit meter-reader die Kamera jederzeit erreicht. Findet sie kein WLAN, öffnet sie nach einer Minute den Fallback-Hotspot `<name> Fallback`, über den du die Zugangsdaten neu setzt.
- **Feste Adresse**: meter-reader ruft die Kamera über ihre IP auf. Gib ihr eine feste Adresse, entweder mit `manual_ip` oder als DHCP-Reservierung im Router.
- **Statusanzeige**: Die rote LED auf der Rückseite blinkt, wenn WLAN oder API nicht verbunden sind.
- **Diagnose**: **Reset-Grund**, **WLAN-Signal**, **Laufzeit**, **Freier Heap** und **Größter freier Block** landen als Entitäten in Home Assistant. Springt die Laufzeit immer wieder auf null und meldet der Reset-Grund einen Brownout, ist das Netzteil zu schwach. Sinkt der freie Speicher stetig, hilft eine kleinere Auflösung.
- **Neustart-Knöpfe**: **Neustart** startet die Kamera neu, **Neustart (Safe Mode)** startet ohne Kamera und Blitz, nur mit WLAN und OTA. Das hilft, wenn eine Konfiguration die Kamera immer wieder abstürzen lässt.

> [!NOTE]
> `capture_delay`, `on_capture_start` und `on_capture_end` gibt es erst ab ESPHome 2026.11. Mit `min_version` bricht der Device Builder bei einer älteren Version mit einem klaren Hinweis ab. Dann aktualisiere das Add-on.

Tipps zur Konfiguration:

- **Blitzhelligkeit**: Fang mit 25 bis 30 % an. Volle Leistung macht die LED heiß und verstärkt Spiegelungen.
- **Belichtung**: Ist der Blitz das einzige Licht, liefert `aec_mode: manual` mit einem festen `aec_value` gleichmäßigere Bilder als die Automatik. Probier Werte zwischen 200 und 600. Dann kannst du `capture_delay` auf 500 ms senken.
- **Auflösung**: 1600×1200 gibt die meisten Pixel je Ziffer. Startet die Kamera damit nicht, fehlt PSRAM oder Strom. 800×600 reicht, wenn das Zählwerk einen großen Teil des Bildes füllt.
- **Bildqualität**: `jpeg_quality: "6"` liefert die schärfsten Kanten. Wird der Speicher knapp, nimm 10 bis 12.
- **Drehen und Spiegeln** stellst du in meter-reader ein. `vertical_flip` und `horizontal_mirror` in ESPHome gehen auch, nötig sind sie nicht.

Home Assistant findet die Kamera nach dem Flashen von selbst und legt das Gerät mit Kamera, Blitz und den Diagnose-Entitäten an. meter-reader braucht davon nur die Snapshot-URL.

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
