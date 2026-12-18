---
title: Home Assistant
description: meter-reader per MQTT-Discovery mit Home Assistant verbinden: Broker, Entitäten und ihre IDs, Topics, Energie-Dashboard und der Umstieg von AI-on-the-edge.
order: 80
slug: home-assistant
section: Verwendung
---

meter-reader legt die Entitäten in Home Assistant über [MQTT-Discovery](https://www.home-assistant.io/integrations/mqtt/#mqtt-discovery) selbst an. Du brauchst einen Broker, etwa das Mosquitto-Add-on, und die MQTT-Integration in Home Assistant.

## Broker verbinden

Den Broker trägst du schon im Einrichtungsassistenten ein, dort kannst du die Verbindung auch testen. Später änderst du ihn auf der Seite **Home Assistant**:

| Einstellung       | Standard               | Beschreibung                                                              |
|-------------------|------------------------|---------------------------------------------------------------------------|
| Broker            | leer                   | `mqtt://host:1883` oder `mqtts://host:8883`                               |
| Benutzername      | leer                   | Benutzer am Broker, beim Mosquitto-Add-on ein Home-Assistant-Benutzer     |
| Passwort          | leer                   | leer lassen, um das gespeicherte zu behalten                              |
| Client-ID         | `meter-reader`         | muss am Broker eindeutig sein                                             |
| MQTT-Discovery    | an                     | Entitäten in Home Assistant anlegen                                       |
| Discovery-Präfix  | `homeassistant`        | wie in der MQTT-Integration                                               |
| Status-Topic      | `homeassistant/status` | meldet Home Assistant hier `online`, wird die Discovery erneut gesendet   |
| Basis-Topic       | `meter-reader`         | darunter liegen Zustände, Verfügbarkeit und Befehle                       |
| Retain            | an                     | der Broker hält den letzten Zustand für neue Abonnenten bereit            |

Nach dem Speichern verbindet sich meter-reader sofort. Ob die Verbindung steht, zeigt die Seite und `/api/health`.

## Entitäten

Je Zähler entsteht ein Gerät. Jedes [Zählwerk](meters.md) bringt drei Entitäten mit, `<entity>` ist die Entity-ID des Zählwerks ohne die Endung `_value`:

| Entität                     | Inhalt                                                       |
|-----------------------------|--------------------------------------------------------------|
| `sensor.<entity>_value`     | übernommener Wert mit Einheit, Geräte- und State-Class       |
| `sensor.<entity>_raw`       | zuletzt gelesener Text, auch verworfene Werte (Diagnose)     |
| `sensor.<entity>_rate`      | Verbrauch pro Minute                                         |

Dazu kommen einmal je Zähler. `<id>` ist bei einem Zähler mit einem Zählwerk dessen `<entity>`, bei mehreren Zählwerken die ID des Zählers mit `_` statt `-`, z. B. `sensor.heizstromzaehler_status`:

| Entität                     | Inhalt                                                       |
|-----------------------------|--------------------------------------------------------------|
| `sensor.<id>_status`        | `ok`, `rejected`, `error` oder `manual`, bei mehreren Zählwerken der schlechteste (Diagnose) |
| `sensor.<id>_error`         | Grund eines Fehlers oder einer Verwerfung, je Zählwerk (Diagnose) |
| `sensor.<id>_last_reading`  | Zeitpunkt der letzten Ablesung (Diagnose)                    |
| `button.<id>_read`          | sofort ablesen                                               |
| `image.<id>`                | bearbeitetes Bild der letzten Ablesung, abschaltbar          |

Die Seite Home Assistant listet die IDs aller Zähler auf. In den Einstellungen eines Zählers stellst du unter Home Assistant Einheit, Geräteklasse, State-Class, Icon und Genauigkeit für alle Zählwerke ein, die Entity-ID des Wert-Sensors beim jeweiligen Zählwerk.

Jedes Zählwerk ist ein eigener Sensor mit State-Class `total_increasing`. So kannst du Hoch- und Niedertarif getrennt ins Energie-Dashboard nehmen, eigene Utility Meter darauf setzen oder beide in einem Template-Sensor zusammenzählen. Bei mehreren Zählwerken heißen die Sensoren nach dem Namen des Zählwerks, etwa „Heizstrom Hochtarif“.

> [!IMPORTANT]
> Home Assistant nutzt die Entity-ID nur beim ersten Anlegen. Gibt es schon eine Entität mit derselben ID, etwa vom bisherigen AI-on-the-edge, hängt Home Assistant `_2` an. Entferne oder benenne die alte Entität vorher um, wenn die neue ihre ID übernehmen soll.

## Umstieg von AI-on-the-edge

Damit Statistik, Utility Meter und Energie-Dashboard weiterlaufen:

1. In Home Assistant die alte Entität umbenennen, z. B. `sensor.wasserzahler_value` zu `sensor.wasserzahler_value_alt`.
2. In meter-reader beim Zählwerk des Zählers die Entity-ID `wasserzahler_value` eintragen und speichern.
3. Auf der Seite Home Assistant **Discovery erneut senden**. Die neue Entität bekommt die frei gewordene ID.
4. Den Zählerstand in der Übersicht von Hand setzen, damit die Plausibilitätsprüfung eine Grundlage hat.

Utility Meter und Energie-Dashboard zeigen auf die Entity-ID und laufen danach mit den Werten von meter-reader weiter. Für das Energie-Dashboard braucht der Sensor die State-Class `total_increasing` und eine passende Geräteklasse (`water`, `gas` oder `energy`).

## Topics

| Topic                                 | Inhalt                                                   |
|---------------------------------------|----------------------------------------------------------|
| `meter-reader/availability`           | `online` oder `offline` (Last Will)                      |
| `meter-reader/<id>/<zählwerk>/value`  | übernommener Wert des Zählwerks als Zahl                 |
| `meter-reader/<id>/<zählwerk>/state`  | JSON mit Text, Status, Fehler, Rate, Wert und Zeit       |
| `meter-reader/<id>/state`             | JSON mit Status, Fehler und Zeit der ganzen Ablesung     |
| `meter-reader/<id>/image`             | JPEG der letzten Ablesung                                |
| `meter-reader/<id>/read`              | `PRESS` startet eine Ablesung                            |

`<zählwerk>` ist die ID des Zählwerks, beim ersten Zählwerk `value`. Wird ein Zähler oder ein Zählwerk gelöscht, entfernt meter-reader auch seine Entitäten aus Home Assistant.
