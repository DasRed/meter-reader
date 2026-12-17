---
title: Zähler einrichten
description: Einen Zähler in meter-reader anlegen: Kamera-URL, Intervall und Wiederholungen, Bildanpassungen, Erkennung, Komma und alle Einstellungen eines Zählers erklärt.
order: 40
slug: zaehler
section: Verwendung
---

## Zähler anlegen

Auf der Startseite **Zähler hinzufügen** wählen und Name, ID, Art und Snapshot-URL eintragen. Die ID besteht aus Kleinbuchstaben, Ziffern und Bindestrichen und steckt später in MQTT-Topics und Entitäten, sie lässt sich nicht ändern. Danach geht es direkt zu [Bild und Bereiche](regions.md).

Jeder Zähler hat drei Seiten:

- **Übersicht**: aktueller Wert, letzte Ablesung, Bild mit den erkannten Stellen, Verlauf der letzten 7 Tage und alle Ablesungen mit Bild. Hier liest du auch sofort ab oder setzt den Wert von Hand.
- **Bild und Bereiche**: Ausrichtung, Rahmen und Referenzen mit Live-Vorschau.
- **Einstellungen**: alle übrigen Werte, nach Abschnitten gegliedert.

## Kamera

| Einstellung           | Standard | Beschreibung                                                               |
|-----------------------|----------|----------------------------------------------------------------------------|
| Snapshot-URL          | leer     | Adresse, die ein JPEG liefert, bei ESPHome z. B. `http://<kamera>:8081/`   |
| Benutzername/Passwort | leer     | Nur für Kameras mit HTTP Basic Auth                                        |
| Intervall             | `300`    | Sekunden zwischen zwei Ablesungen, mindestens 10                           |
| Timeout               | `20`     | Sekunden, die auf das Bild gewartet wird                                   |
| Wiederholungen        | `2`      | Weitere Versuche, wenn das Bild nicht kommt                                |
| Pause                 | `10`     | Sekunden zwischen den Versuchen                                            |

> [!TIP]
> Liefert die Kamera oft kein Bild oder startet sie neu, liegt es meist an der Hardware: ein zu schwaches Netzteil oder Brownout beim Einschalten des Blitzes. Ein Netzteil mit 2 A und ein kurzes, dickes Kabel helfen oft mehr als jede Einstellung.

Wie du die Kamera so einrichtest, dass sie diese URL liefert, steht unter [Kamera einrichten](camera.md).

## Bild

Drehung (0°, 90°, 180°, 270°), Feindrehung von -45° bis 45°, Spiegeln und die JPEG-Qualität der gespeicherten Bilder. Drehung und Feindrehung stellst du am bequemsten im Editor unter [Bild und Bereiche](regions.md) ein.

## Bildanpassungen

Sie wirken auf das ganze Bild, bevor die Bereiche ausgeschnitten werden, und entsprechen den Möglichkeiten von AI-on-the-edge.

| Einstellung   | Bereich        | Wirkung                                                              |
|---------------|----------------|----------------------------------------------------------------------|
| Auto-Kontrast | an/aus         | Streckt das dunkelste und hellste Prozent auf Schwarz und Weiß       |
| Helligkeit    | -100 bis 100   | Hebt oder senkt alle Werte                                           |
| Kontrast      | -100 bis 100   | Spreizt oder staucht um die Mitte                                    |
| Gamma         | 0,2 bis 5      | Über 1 hellt dunkle Bereiche auf                                     |
| Sättigung     | -100 bis 100   | -100 ergibt Grau, positive Werte verstärken die Farben               |
| Schärfe       | 0 bis 100      | Unscharfmaske                                                        |
| Graustufen    | an/aus         | Nur Helligkeit                                                       |
| Invertieren   | an/aus         | Für helle Ziffern auf dunklem Grund nicht nötig, die Modelle kennen beides |

## Erkennung

| Einstellung        | Standard       | Beschreibung                                                                 |
|--------------------|----------------|------------------------------------------------------------------------------|
| Modell für Ziffern | `dig-class100` | `dig-class100`, `dig-cont` oder `dig-class11`, siehe [Modelle](models.md)    |
| Modell für Zeiger  | `ana-cont`     | `ana-cont` oder `ana-class100`                                               |
| Bereiche angleichen| an             | Streckt den Kontrast jedes Bereichs für sich, hilft bei ungleichem Licht     |
| Mindestsicherheit  | `0,5`          | Nur `dig-cont`: darunter gilt die Ziffer als unlesbar (N)                    |

## Wert

| Einstellung                  | Standard | Beschreibung                                                                   |
|------------------------------|----------|--------------------------------------------------------------------------------|
| Kommaverschiebung            | `0`      | `-3` setzt die letzten drei Stellen hinter das Komma: `00793106` wird `793,106` |
| Übergangsbeginn              | `9,2`    | Zeigerstand, ab dem die Ziffer vor den Zeigern als drehend gilt                |
| Erweiterte Auflösung         | aus      | Hängt den Bruchteil der letzten Stelle als weitere Nachkommastelle an          |
| Unlesbare führende Stellen ignorieren | aus | Führende N fallen weg, statt einen Fehler auszulösen                   |
| Letzte Ziffer dreht stufenlos| aus      | Für Zähler, deren Rolle vor dem ersten Zeiger mitläuft statt zu springen       |

Die Abschnitte Plausibilität und Home Assistant erklären [Plausibilität](plausibility.md) und [Home Assistant](home-assistant.md).

## Wert von Hand setzen

Nach einem Zählertausch oder wenn die Prüfung einen echten Wert dauerhaft verwirft, setzt du in der Übersicht den aktuellen Stand. Er wird sofort veröffentlicht und ist die neue Grundlage der Plausibilitätsprüfung.
