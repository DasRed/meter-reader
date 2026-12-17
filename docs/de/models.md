---
title: Modelle
description: Welche TFLite-Modelle von AI-on-the-edge meter-reader nutzt, wie du Versionen wählst, auf Updates prüfst, automatisch aktualisierst oder eigene Modelle lädst.
order: 60
slug: modelle
section: Verwendung
---

meter-reader nutzt die trainierten Modelle von [AI-on-the-edge](https://github.com/jomjol/AI-on-the-edge-device). Sie werden nicht mit dem Image ausgeliefert, sondern beim Start und bei jeder Auswahl aus dem Ordner `sd-card/config` des Repositorys geladen und im Config-Ordner unter `models/` gespeichert. Die Auswertung läuft in einem TFLite-Interpreter in reinem TypeScript, ohne native Bibliotheken.

## Arten

| Typ            | Für     | Ergebnis                                   | Hinweis                                                |
|----------------|---------|--------------------------------------------|--------------------------------------------------------|
| `dig-class100` | Ziffern | Zehntel einer Ziffer, z. B. `7,1`          | Standard, am robustesten bei halb gedrehten Rollen     |
| `dig-cont`     | Ziffern | stufenloser Wert mit Sicherheit            | nutzt die Mindestsicherheit, unsicher wird zu N        |
| `dig-class11`  | Ziffern | ganze Ziffern oder N zwischen zwei Ziffern | ältestes Modell, nur ganze Stellen                     |
| `ana-cont`     | Zeiger  | Winkel als Sinus und Kosinus, stufenlos    | Standard für Zeiger                                    |
| `ana-class100` | Zeiger  | Zehntel einer Umdrehung                    | liegt derzeit nicht im Repository, nur per eigener URL |

Welches Modell ein Zähler nutzt, stellst du in seinen Einstellungen unter Erkennung ein. Die Version gilt für alle Zähler.

## Seite Modelle

Je Typ zeigt eine Karte die genutzte Datei und Version, ob sie installiert ist, die neueste Version im Repository und die Eingabegröße des Modells. Gibt es eine neuere Version, erscheint **Update verfügbar** mit einem Knopf zum Installieren.

Unter **Andere Version wählen** kannst du

- jede Version aus dem Repository installieren, auch eine ältere; Versionen, die noch auf der Platte liegen, sind mit **lokal vorhanden** markiert und brauchen keinen Download,
- oder eine eigene TFLite-Datei per URL laden. Sie braucht dieselben Ein- und Ausgaben wie die Modelle von AI-on-the-edge.

Eine Version, die du dort selbst wählst und die nicht die neueste ist, wird **fixiert**: Das automatische Update ersetzt sie nicht. Installierst du wieder die neueste Version, ist die Fixierung aufgehoben.

## Ältere Versionen

Nach einem Update oder Wechsel bleibt die bisherige Datei auf der Platte. Wie viele ältere Versionen je Typ erhalten bleiben, legt **Ältere Versionen je Typ behalten** fest (Standard 2, Schlüssel `models.keepVersions`). Darüber hinaus löscht meter-reader die ältesten Dateien; `0` löscht alte Versionen sofort. Damit kommst du nach einem missglückten Update ohne Download zurück.

Vor dem Speichern prüft meter-reader, ob der Interpreter die Datei lesen kann. Klappt das nicht oder schlägt der Download fehl, bleibt die bisherige Version aktiv.

## Updates

| Einstellung                      | Standard                       | Beschreibung                                                       |
|----------------------------------|--------------------------------|--------------------------------------------------------------------|
| Automatisch aktualisieren        | aus                            | Installiert neuere Versionen selbst, sobald die Prüfung sie findet |
| Stunden zwischen den Prüfungen   | `24`                           | Wie oft das Repository geprüft wird                                |
| Ältere Versionen je Typ behalten | `2`                            | Wie viele ältere Dateien je Typ auf der Platte bleiben             |
| Repository                       | `jomjol/AI-on-the-edge-device` | GitHub-Repository der Modelle                                      |
| Branch                           | `main`                         | Branch im Repository                                               |
| Ordner                           | `sd-card/config`               | Ordner mit den `.tflite`-Dateien                                   |

Mit **Nach Updates suchen** prüfst du sofort. Die GitHub-API erlaubt ohne Token 60 Anfragen pro Stunde; für häufige Prüfungen setzt du `METER_READER_GITHUB_TOKEN`, siehe [Konfiguration](configuration.md).

> [!NOTE]
> Ein neues Modell liest nicht automatisch besser. Prüf nach einem Update die nächsten Ablesungen in der Übersicht des Zählers.
