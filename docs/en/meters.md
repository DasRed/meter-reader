---
title: Set up a meter
description: Add a meter to meter-reader: camera URL, interval and retries, image adjustments, recognition, decimal point and every other setting of a meter explained.
order: 40
slug: meters
section: Usage
---

## Add a meter

On the start page choose **Add meter** and enter name, id, kind and snapshot URL. The id consists of lowercase letters, digits and hyphens and becomes part of MQTT topics and entities; it cannot be changed. Afterwards you land on [Picture and regions](regions.md).

Every meter has three pages:

- **Overview**: current value of every register, last reading, picture with the recognised positions, a chart over the whole kept period and all readings with their picture, page by page with 10, 25, 50 or 100 entries per page; you can delete single ones. Here you also read right away or set the value by hand.
- **Picture and regions**: orientation, boxes and references with live preview.
- **Settings**: all other values, grouped in sections. Under **General** you also set how long the readings are kept: 30 days by default, 3 to 365 are possible. Older ones are deleted with their pictures.

## Camera

| Setting             | Default | Description                                                              |
|---------------------|---------|--------------------------------------------------------------------------|
| Snapshot URL        | empty   | address that delivers a JPEG, with ESPHome e.g. `http://<camera>:8081/`  |
| Username/password   | empty   | only for cameras with HTTP basic auth                                    |
| Interval            | `300`   | seconds between two readings, at least 10                                |
| Timeout             | `20`    | seconds to wait for the picture                                          |
| Retries             | `2`     | further attempts if the picture does not come                            |
| Pause               | `10`    | seconds between the attempts                                             |

> [!TIP]
> If the camera often delivers no picture or restarts, the cause is usually hardware: a weak power supply or a brownout when the flash turns on. A 2 A power supply and a short, thick cable often help more than any setting.

How to set up the camera so that it serves this URL is described in [Set up the camera](camera.md).

## Picture

Rotation from 0° to 360° in tenths of a degree, mirroring and the JPEG quality of the stored pictures. The rotation is easiest to set in the editor under [Picture and regions](regions.md). Settings of older versions with rotation and fine rotation are added up to one angle on load, 180° and 13° become 193°.

## Image adjustments

They apply to the whole picture before the regions are cut out and match what AI-on-the-edge offers.

| Setting       | Range          | Effect                                                              |
|---------------|----------------|---------------------------------------------------------------------|
| Auto contrast | on/off         | stretches the darkest and brightest percent to black and white      |
| Brightness    | -100 to 100    | raises or lowers all values                                         |
| Contrast      | -100 to 100    | spreads or squeezes around the middle                               |
| Gamma         | 0.2 to 5       | above 1 brightens dark areas                                        |
| Saturation    | -100 to 100    | -100 gives gray, positive values boost the colours                  |
| Sharpness     | 0 to 100       | unsharp mask                                                        |
| Grayscale     | on/off         | brightness only                                                     |
| Invert        | on/off         | not needed for light digits on dark ground, the models know both    |

## Recognition

| Setting            | Default        | Description                                                              |
|--------------------|----------------|--------------------------------------------------------------------------|
| Model for digits   | `dig-class100` | `dig-class100`, `dig-cont` or `dig-class11`, see [Models](models.md)     |
| Model for pointers | `ana-cont`     | `ana-cont` or `ana-class100`                                             |
| Normalize regions  | on             | stretches the contrast of every region on its own, helps with uneven light |
| Confidence threshold | `0.5`        | `dig-cont` only: below this the digit counts as unreadable (N)           |

## Registers

Some meters have more than one row of digits, for example a heating meter with high and low tariff. Instead of two meters with the same camera, a meter gets as many **registers** as it needs. One picture, one reading, but every register has

- its own regions, drawn under [Picture and regions](regions.md),
- its own value with decimal shift and the other settings below,
- its own [plausibility check](plausibility.md) and its own last value,
- its own value sensor in the device of the meter in [Home Assistant](home-assistant.md).

In the settings the registers are a list you open one by one. The head of each shows its last value, the entity id and the number of its regions. **Add register** saves the form and adds a new register; draw its regions on the picture afterwards. **Remove register** deletes it with its regions, and its sensor disappears from Home Assistant.

| Setting   | Default           | Description                                                                    |
|-----------|-------------------|--------------------------------------------------------------------------------|
| Name      | empty             | e.g. `High tariff`; shown in the web UI and as name of the sensor              |
| Entity id | `<id>_<register>` | object id of the value sensor, the first register of a meter is `<id>_value`   |

A meter with one register has an empty name and the sensor `sensor.<id>_value`.

### Value

Every register has these settings on its own:

| Setting                              | Default | Description                                                                  |
|--------------------------------------|---------|------------------------------------------------------------------------------|
| Decimal shift                        | `0`     | `-3` puts the last three positions behind the point: `00793106` becomes `793.106` |
| Transition start                     | `9.2`   | pointer value from which the digit before the pointers counts as turning     |
| Extended resolution                  | off     | adds the fraction of the last position as one more decimal                   |
| Ignore leading unreadable positions  | off     | leading N are dropped instead of failing                                     |
| Last digit turns continuously        | off     | for meters whose roll before the first pointer turns along instead of jumping |
| Check pointer carry                  | on      | reads every pointer together with the next lower one, see below              |

**Check pointer carry**: a pointer always stands at its digit plus a tenth of the next lower pointer. While the lower one is between 5 and 9.9, the higher one has not reached its next digit yet. If the higher one then shows just past a digit, for example 3.3 above a lower one at 9.8, the digit before counts: 2 instead of 3, the pointer really stands at 2.98. With the lower one between 0 and 5 it stays 3. Without the check only a narrow band of ±0.3 around the digit decides, as in AI-on-the-edge.

The plausibility of a register and the section Home Assistant are explained in [Plausibility](plausibility.md) and [Home Assistant](home-assistant.md).

## Delete readings

In the table **Readings** of the overview, choose wrong readings and remove them with **Delete selected**, together with their pictures. This only affects meter-reader: Home Assistant gets nothing and keeps its values and its history. If the current value of a register came from a deleted reading, the newest accepted value left applies again. It is the base of the next plausibility check.

## Set the value by hand

After a meter swap, or when the check keeps rejecting a real value, set the current reading in the overview, with several registers for the one you choose. It is published right away and becomes the new base of the plausibility check.
