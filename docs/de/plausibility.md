---
title: Plausibilität
description: Wie meter-reader falsch gelesene Werte erkennt: nur steigende Werte, größte Änderung pro Minute, Zittern, unlesbare Stellen und Übernahme nach Verwerfungen.
order: 70
slug: plausibilitaet
section: Verwendung
---

Ein Zähler läuft nur vorwärts und nicht beliebig schnell. Die Plausibilitätsprüfung vergleicht jede Ablesung mit dem letzten übernommenen Wert und schützt Home Assistant vor Ausreißern, etwa durch eine Spiegelung oder eine halb gedrehte Rolle.

Hat ein Zähler mehrere [Zählwerke](meters.md), prüft meter-reader jedes für sich mit seinen eigenen Einstellungen und seinem eigenen letzten Wert. Wird ein Zählwerk verworfen, bleibt der Wert des anderen trotzdem übernommen; der Status der Ablesung ist der schlechteste der Zählwerke.

## Einstellungen

Du findest sie in den Einstellungen des Zählers beim jeweiligen Zählwerk.

| Einstellung                 | Standard     | Beschreibung                                                                            |
|-----------------------------|--------------|-----------------------------------------------------------------------------------------|
| Größte Änderung             | `0,1`        | Größte erlaubte Änderung in der Einheit des Zählers, `0` = keine Grenze                 |
| Größte Änderung pro         | Minute       | `Minute` teilt die Änderung durch die vergangene Zeit, `absolut` vergleicht direkt      |
| Fallende Werte erlauben     | aus          | Aus: Ein kleinerer Wert als der vorherige wird verworfen                                |
| Zitterschwelle              | `0`          | Änderungen bis zu so vielen Schritten der letzten Nachkommastelle werden ignoriert      |
| Übernehmen nach Verwerfungen| `0`          | Ein verworfener Wert wird übernommen, wenn er so oft hintereinander gelesen wurde       |
| Vorheriger Wert gültig für  | `0`          | Minuten, nach denen der vorherige Wert nicht mehr genutzt wird, `0` = immer             |
| Unlesbare Stellen auffüllen | an           | Unlesbare Stellen (N) werden aus dem vorherigen Wert übernommen                         |

## Beispiel Wasserzähler

Ein Haushalt zapft selten mehr als 30 Liter pro Minute. Bei einem Zähler in m³ sind das `0,03` pro Minute; mit etwas Luft passt eine größte Änderung von `0,1` pro Minute. Fallende Werte bleiben aus.

## Was passiert bei einem Ausreißer?

- Die Ablesung bekommt den Status **Verworfen** mit dem Grund, Home Assistant behält den letzten Wert.
- Im Verlauf siehst du den gelesenen Wert und das Bild dazu.
- Ist der Wert doch richtig, etwa nach einer längeren Pause mit hohem Verbrauch, setzt du ihn in der Übersicht von Hand oder nutzt **Übernehmen nach Verwerfungen**: Liest meter-reader denselben Wert mehrmals hintereinander, wird er übernommen.

## Unlesbare Stellen

Kann ein Modell eine Stelle nicht lesen, steht dort ein `N`. Mit **Unlesbare Stellen auffüllen** nimmt meter-reader die Ziffer an derselben Stelle aus dem letzten Wert, sonst schlägt die Ablesung fehl. Die führenden Nullen eines Zählers sind oft schlecht beleuchtet; dafür gibt es unter Wert **Unlesbare führende Stellen ignorieren**.
