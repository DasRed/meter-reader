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

- **Übersicht**: aktueller Wert jedes Zählwerks, letzte Ablesung, Bild mit den erkannten Stellen, Diagramm über den ganzen aufbewahrten Zeitraum und alle Ablesungen mit Bild, seitenweise mit 10, 25, 50 oder 100 Einträgen pro Seite; einzelne kannst du löschen. Hier liest du auch sofort ab oder setzt den Wert von Hand.
- **Bild und Bereiche**: Ausrichtung, Rahmen und Referenzen mit Live-Vorschau.
- **Einstellungen**: alle übrigen Werte, nach Abschnitten gegliedert. Unter **Allgemein** legst du auch fest, wie lange die Ablesungen bleiben: Standard 30 Tage, 3 bis 365 sind möglich. Ältere werden mit ihren Bildern gelöscht.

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

Drehung von 0° bis 360° in Zehntelgrad, Spiegeln und die JPEG-Qualität der gespeicherten Bilder. Die Drehung stellst du am bequemsten im Editor unter [Bild und Bereiche](regions.md) ein. Einstellungen älterer Versionen mit Drehung und Feindrehung werden beim Laden zu einem Winkel zusammengezählt, 180° und 13° werden 193°.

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

## Zählwerke

Manche Zähler haben mehr als eine Zahlenreihe, etwa ein Heizstromzähler mit Hoch- und Niedertarif. Statt dafür zwei Zähler mit derselben Kamera anzulegen, bekommt ein Zähler beliebig viele **Zählwerke**. Ein Bild, eine Ablesung, aber jedes Zählwerk hat

- seine eigenen Bereiche, gezeichnet unter [Bild und Bereiche](regions.md),
- seinen eigenen Wert mit Kommaverschiebung und den übrigen Einstellungen unten,
- seine eigene [Plausibilitätsprüfung](plausibility.md) und seinen eigenen letzten Wert,
- seinen eigenen Wert-Sensor im Gerät des Zählers in [Home Assistant](home-assistant.md).

In den Einstellungen stehen die Zählwerke als aufklappbare Liste. Jedes zeigt im Kopf seinen letzten Wert, die Entity-ID und die Zahl seiner Bereiche. **Zählwerk hinzufügen** speichert das Formular und legt ein neues Zählwerk an, dessen Bereiche du danach auf dem Bild zeichnest. **Zählwerk entfernen** löscht es mit seinen Bereichen, sein Sensor verschwindet aus Home Assistant.

| Einstellung | Standard          | Beschreibung                                                                         |
|-------------|-------------------|--------------------------------------------------------------------------------------|
| Name        | leer              | z. B. `Hochtarif`; erscheint in der Oberfläche und als Name des Sensors              |
| Entity-ID   | `<id>_<zählwerk>` | Object-ID des Wert-Sensors, das erste Zählwerk eines Zählers heißt `<id>_value`      |

Ein Zähler mit nur einem Zählwerk hat einen leeren Namen und den Sensor `sensor.<id>_value`.

### Wert

Jedes Zählwerk hat diese Einstellungen für sich:

| Einstellung                  | Standard | Beschreibung                                                                   |
|------------------------------|----------|--------------------------------------------------------------------------------|
| Kommaverschiebung            | `0`      | `-3` setzt die letzten drei Stellen hinter das Komma: `00793106` wird `793,106` |
| Übergangsbeginn              | `9,2`    | Zeigerstand, ab dem die Ziffer vor den Zeigern als drehend gilt                |
| Erweiterte Auflösung         | aus      | Hängt den Bruchteil der letzten Stelle als weitere Nachkommastelle an          |
| Unlesbare führende Stellen ignorieren | aus | Führende N fallen weg, statt einen Fehler auszulösen                   |
| Letzte Ziffer dreht stufenlos| aus      | Für Zähler, deren Rolle vor dem ersten Zeiger mitläuft statt zu springen       |
| Zeigerübertrag prüfen        | an       | Liest jeden Zeiger zusammen mit dem nächstkleineren, siehe unten               |

**Zeigerübertrag prüfen**: Ein Zeiger steht immer bei seiner Ziffer plus einem Zehntel des nächstkleineren Zeigers. Steht der kleinere zwischen 5 und 9,9, hat der größere seine nächste Ziffer noch nicht erreicht. Zeigt der größere dann knapp hinter einer Ziffer, etwa 3,3 über einem kleineren bei 9,8, gilt die Ziffer davor: 2 statt 3, der Zeiger steht in Wahrheit bei 2,98. Steht der kleinere zwischen 0 und 5, bleibt es bei 3. Ohne die Prüfung entscheidet nur ein schmaler Bereich von ±0,3 um die Ziffer, wie bei AI-on-the-edge.

Die Plausibilität eines Zählwerks und den Abschnitt Home Assistant erklären [Plausibilität](plausibility.md) und [Home Assistant](home-assistant.md).

## Ablesungen löschen

In der Tabelle **Ablesungen** der Übersicht wählst du falsche Ablesungen aus und löschst sie mit **Ausgewählte löschen**, samt ihren Bildern. Das betrifft nur meter-reader: Home Assistant bekommt nichts geschickt und behält seine Werte und seinen Verlauf. Stammte der aktuelle Wert eines Zählwerks aus einer gelöschten Ablesung, gilt wieder der neueste übrige akzeptierte Wert. Er ist die Grundlage der nächsten Plausibilitätsprüfung.

## Wert von Hand setzen

Nach einem Zählertausch oder wenn die Prüfung einen echten Wert dauerhaft verwirft, setzt du in der Übersicht den aktuellen Stand, bei mehreren Zählwerken für das gewählte. Er wird sofort veröffentlicht und ist die neue Grundlage der Plausibilitätsprüfung.
