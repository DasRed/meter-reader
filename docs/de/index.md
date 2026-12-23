---
title: Überblick
description: meter-reader liest Wasser-, Gas-, Wärme- und Stromzähler per Kamerabild mit den Modellen von AI-on-the-edge und schickt die Werte per MQTT an Home Assistant.
order: 0
section: Einstieg
---

## Was ist meter-reader?

meter-reader liest analoge Zähler über ein Kamerabild aus. Die Kamera, etwa eine ESP32-CAM mit ESPHome, liefert nur ein Foto per HTTP. Alles andere passiert im Container: Bild drehen und anpassen, jede Ziffernrolle und jeden Zeiger mit den TFLite-Modellen von [AI-on-the-edge](https://github.com/jomjol/AI-on-the-edge-device) erkennen, den Wert auf Plausibilität prüfen und per MQTT-Discovery an Home Assistant senden.

Du stellst alles in der Weboberfläche ein, jedes Detail:

- **Zähler**: beliebig viele, jeder mit eigener Kamera-URL, Intervall, Bildanpassungen und Home-Assistant-Entitäten.
- **Zählwerke**: ein Zähler kann mehrere Zahlenreihen haben, etwa Hoch- und Niedertarif beim Heizstrom; jede wird aus einem Bild für sich gelesen, geprüft und als eigener Sensor gemeldet.
- **Bild und Bereiche**: Drehen in Zehntelgrad, Spiegeln und Rahmen für Ziffern und Zeiger direkt auf dem aktuellen Kamerabild zeichnen, mit Live-Vorschau der Erkennung.
- **Bildanpassungen**: Helligkeit, Kontrast, Gamma, Sättigung, Schärfe, Graustufen, Invertieren, Auto-Kontrast und Kontrast je Bereich.
- **Ausrichtung**: Referenzmarken, mit denen jedes Bild vor dem Lesen verschoben und gedreht wird, wenn die Kamera etwas verrutscht.
- **Modelle**: Ziffern und Zeiger, Version wählbar, Hinweis auf neue Versionen, Update per Klick oder automatisch.
- **Plausibilität**: nur steigend, größte Änderung pro Minute oder absolut, Zittern ausblenden, unlesbare Stellen auffüllen.
- **Home Assistant**: Entitäten für Wert, Rohwert, Verbrauch pro Minute, Status, Fehler, letzte Ablesung, Bild und einen Knopf zum Ablesen.

## Warum ich AI-on-the-edge abgelöst habe

Auf der ESP32-CAM macht AI-on-the-edge alles auf einmal: Foto, Bildverarbeitung, Erkennung mit TensorFlow Lite, Weboberfläche und MQTT – auf einem Mikrocontroller mit ein paar Megabyte Speicher. Das hat den kleinen Chip dauerhaft ausgelastet, und bei mir lief es nie richtig zuverlässig. Die Modelle selbst sind gut, deshalb nutzt meter-reader sie weiter – nur eben auf dem Server.

- **Die Kamera bleibt dumm**: ESPHome liefert einen Snapshot per HTTP und schaltet den Blitz – mehr nicht
- **Nachvollziehbar**: Jede Ablesung liegt mit Bild im Verlauf, Fehler lassen sich am Bild erklären
- **Ein Container für alle Zähler**: Wasser, Gas, Wärme oder Strom, jeder mit eigener Kamera und eigenem Intervall
- Mit ai-digit bin ich vor Jahren daran gescheitert, selbst ein Netz für Zählerziffern zu trainieren. Diesmal nutze ich die trainierten Modelle von AI-on-the-edge

## Für wen?

Für alle, die einen Zähler ohne Smart-Meter-Schnittstelle in Home Assistant haben wollen und die Kamera möglichst dumm halten möchten. Die Erkennung läuft auf dem Server statt auf dem Mikrocontroller, Bilder und Verlauf bleiben nachvollziehbar und du kannst mehrere Zähler mit einem Container lesen.

## So funktioniert es

1. Zum Intervall holt meter-reader das Bild von der Snapshot-URL.
2. Das Bild wird gedreht, gespiegelt, an den Referenzen ausgerichtet und angepasst.
3. Jeder Bereich wird ausgeschnitten, auf die Eingabegröße des Modells gebracht und erkannt.
4. Aus den Stellen jedes Zählwerks entsteht eine Zahl; Übergänge zwischen zwei Ziffern löst die nächst niedrigere Stelle auf, wie bei AI-on-the-edge.
5. Die Plausibilitätsprüfung vergleicht jedes Zählwerk mit seinem letzten Wert und verwirft Ausreißer.
6. Wert, Status und Bild gehen per MQTT an Home Assistant, Ablesung und Bilder landen im Verlauf.

Alle Daten liegen in einem Config-Ordner: `settings.yaml`, die SQLite-Datenbank mit dem Verlauf, die Modelle, die Referenzen und die Bilder.

## Status

Im Einsatz an einem Wasserzähler mit ESP32-CAM und ESPHome. Das Image wird bei jedem Release nach `ghcr.io/dasred/meter-reader` gebaut, für `linux/amd64` und `linux/arm64`. Die Modelle gehören zu AI-on-the-edge und werden zur Laufzeit von GitHub geladen.

## Weiter

1. [Installation](installation.md)
2. [Konfiguration](configuration.md)
3. [Kamera einrichten](camera.md)
4. [Zähler einrichten](meters.md)
5. [Bild und Bereiche](regions.md)
6. [Modelle](models.md)
7. [Plausibilität](plausibility.md)
8. [Home Assistant](home-assistant.md)
