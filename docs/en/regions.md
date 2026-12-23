---
title: Picture and regions
description: In the editor of meter-reader turn the camera picture, draw boxes for digit rolls and pointers and set references, with a live preview of the recognition.
order: 50
slug: regions
section: Usage
---

On the page **Picture and regions** of a meter you set up the recognition on the real camera picture. The picture is loaded once. The browser turns, mirrors, aligns and adjusts it, so you see every change at once. A moment later the server shows what the models read, on exactly this picture. Nothing is stored until you press **Save**. Before that, the server checks that rotation, boxes and references fit the picture.

## Turn the picture

1. Fetch a fresh photo from the camera with **New picture**. If the camera does not answer, the editor takes the picture of the last stored reading and says so.
2. Under orientation set the **rotation** from 0° to 360° until the row of digits stands upright and level. The slider moves in tenths of a degree, you can also type the value into the field next to it. **−0.1** and **+0.1** turn by a tenth of a degree, the arrow by 90°. The guide lines at the selected box help to get it level.
3. Mirror if needed, for example for a camera behind a mirror.

The rotation always starts from the camera picture: 2.7° and then 0° again gives the unturned picture. Near 90° and 270° width and height of the picture swap.

Boxes and references are drawn on the turned picture. After turning or mirroring the old references show something else, so meter-reader cuts them anew from the current picture on save. Check then that boxes and references still sit in the right place.

## Draw boxes

- Choose **Draw digit** or **Draw pointer** and drag a box on the picture.
- Dragging a box moves it, the corner changes its size. The values can also be typed in as numbers.
- **Copy to the right** adds a copy at the same distance as to the box before. A row of digits takes a few clicks.
- **Same size for all** gives every box of the same kind the size of the selected one.
- **Sort left to right** fixes the order. The order is the order of the positions, from the highest to the lowest.

The digit should fill the box with a small margin, also at top and bottom. The models were trained with a narrow margin around the digit; a box that cuts the digit lowers the confidence a lot.

The list next to the picture shows every box as the model gets it, with the recognised value.

## Registers

If the meter has several [registers](meters.md), choose under Regions with **New regions belong to** which register the next boxes belong to. A selected box moves to another one with **Register**. The boxes are then numbered per register, `2.3` is the third position of the second register.

- The order of the positions counts per register; the arrows move a box within its register.
- **Sort left to right** sorts every register on its own.
- The result below the picture shows the value read for every register.

## Pointers

Pointers get a square box around the whole dial. If the scale runs counter clockwise, tick **Scale runs counter clockwise** at the box. The position before the first pointer is decided with the help of the pointer, see transition start under [Set up a meter](meters.md#value).

## References

References are small, sharp marks next to the digits, for example a corner of the counter or a screw. With **Align with the references** meter-reader searches them in every picture and moves and turns the picture until they are back in place. That way the boxes fit even if the camera shifted a little.

- Two references far apart give shift and rotation, one reference gives the shift only.
- The search looks for the shape, not the brightness: a weaker flash or another exposure does not matter.
- The cut-out of a new or moved reference is taken on save from the picture you see, aligned with the other references. The picture does not jump afterwards. So save when the picture is good.
- A reference has to lie completely in the picture, otherwise the server refuses to save.
- Search range and largest difference are set in the settings of the meter, section alignment.

## Contrast per region

**Normalize the contrast of every region** stretches brightness and contrast of every cut-out on its own. With a flash from the front, reflections or dark corners this usually helps more than any adjustment of the whole picture. The image adjustments below apply to the whole picture.

> [!TIP]
> If the flash reflects on the cover, diffuse light helps: a piece of baking paper or matt tape in front of the LED, or a camera placed slightly at an angle.
