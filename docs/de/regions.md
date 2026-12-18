---
title: Bild und Bereiche
description: Im Editor von meter-reader das Kamerabild drehen, Rahmen für Ziffernrollen und Zeiger ziehen und Referenzen setzen, mit Live-Vorschau der Erkennung.
order: 50
slug: bereiche
section: Verwendung
---

Auf der Seite **Bild und Bereiche** eines Zählers richtest du die Erkennung am echten Kamerabild ein. Jede Änderung zeigt nach einem kurzen Moment, was die Modelle lesen. Gespeichert wird erst mit **Speichern**.

## Bild drehen

1. Mit **Neues Bild** ein frisches Foto von der Kamera holen.
2. Unter Ausrichtung die **Drehung** wählen, bis die Ziffern ungefähr aufrecht stehen.
3. Mit der **Feindrehung** nachjustieren, bis die Ziffernreihe waagerecht liegt. Die Hilfslinien am ausgewählten Rahmen helfen dabei.
4. Bei Bedarf spiegeln, etwa bei einer Kamera hinter einem Spiegel.

Rahmen und Referenzen werden immer auf dem gedrehten Bild gezeichnet. Änderst du die Drehung später, musst du sie neu setzen.

## Rahmen zeichnen

- **Ziffer zeichnen** oder **Zeiger zeichnen** wählen und auf dem Bild einen Rahmen aufziehen.
- Rahmen ziehen verschiebt ihn, die Ecke ändert die Größe. Die Werte lassen sich auch als Zahl eingeben.
- **Rechts daneben kopieren** legt eine Kopie im gleichen Abstand wie zum vorherigen Rahmen an. So entsteht eine Ziffernreihe in wenigen Klicks.
- **Gleiche Größe für alle** übernimmt die Größe des ausgewählten Rahmens für alle anderen derselben Art.
- **Von links nach rechts sortieren** bringt die Reihenfolge in Ordnung. Die Reihenfolge ist die der Stellen, von der höchsten zur niedrigsten.

Am besten füllt die Ziffer den Rahmen mit etwas Rand aus, auch oben und unten. Die Modelle wurden mit einem schmalen Rand um die Ziffer trainiert; schneidet der Rahmen die Ziffer ab, sinkt die Sicherheit deutlich.

In der Liste neben dem Bild siehst du je Rahmen den Ausschnitt, wie ihn das Modell bekommt, und den erkannten Wert.

## Zählwerke

Hat der Zähler mehrere [Zählwerke](meters.md), wählst du unter Bereiche bei **Neue Bereiche gehören zu**, zu welchem Zählwerk die nächsten Rahmen gehören. Ein ausgewählter Rahmen lässt sich über **Zählwerk** einem anderen zuordnen. Die Rahmen sind dann je Zählwerk nummeriert, `2.3` ist die dritte Stelle des zweiten Zählwerks.

- Die Reihenfolge der Stellen gilt je Zählwerk; die Pfeile verschieben einen Rahmen innerhalb seines Zählwerks.
- **Von links nach rechts sortieren** sortiert jedes Zählwerk für sich.
- Das Ergebnis unter dem Bild zeigt den gelesenen Wert jedes Zählwerks.

## Zeiger

Zeiger bekommen einen quadratischen Rahmen um die ganze Skala. Läuft die Skala gegen den Uhrzeigersinn, setzt du beim Rahmen **Skala läuft gegen den Uhrzeigersinn**. Die Stelle vor dem ersten Zeiger wird mithilfe des Zeigers entschieden, siehe Übergangsbeginn unter [Zähler einrichten](meters.md#wert).

## Referenzen

Referenzen sind kleine, scharfe Merkmale neben den Ziffern, etwa eine Ecke des Zählwerks oder eine Schraube. Mit **Mit den Referenzen ausrichten** sucht meter-reader sie in jedem Bild und verschiebt und dreht das Bild, bis sie wieder an ihrem Platz sind. So passen die Rahmen auch, wenn die Kamera etwas verrutscht.

- Zwei Referenzen weit auseinander ergeben Verschiebung und Drehung, eine Referenz nur die Verschiebung.
- Gesucht wird nach der Form, nicht nach der Helligkeit: Ein schwächerer Blitz oder eine andere Belichtung stören nicht.
- Der Ausschnitt einer Referenz wird beim Speichern aus dem aktuellen Bild geschnitten. Speichere also, wenn das Bild gut ist.
- Suchbereich und größte Abweichung stellst du in den Einstellungen des Zählers im Abschnitt Ausrichtung ein.

## Kontrast je Bereich

**Kontrast jedes Bereichs angleichen** streckt Helligkeit und Kontrast jedes Ausschnitts für sich. Bei Zählern mit Blitz von vorn, Spiegelungen oder dunklen Ecken bringt das meist mehr als jede Anpassung des ganzen Bildes. Die Bildanpassungen darunter wirken auf das ganze Bild.

> [!TIP]
> Spiegelt der Blitz auf der Abdeckung, hilft diffuses Licht: ein Stück Butterbrotpapier oder mattes Klebeband vor der LED, oder die Kamera leicht schräg stellen.
