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

- **Overview**: current value, last reading, picture with the recognised positions, history of the last 7 days and all readings with their picture. Here you also read right away or set the value by hand.
- **Picture and regions**: orientation, boxes and references with live preview.
- **Settings**: all other values, grouped in sections.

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

Rotation (0°, 90°, 180°, 270°), fine rotation from -45° to 45°, mirroring and the JPEG quality of the stored pictures. Rotation and fine rotation are easiest to set in the editor under [Picture and regions](regions.md).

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

## Value

| Setting                              | Default | Description                                                                  |
|--------------------------------------|---------|------------------------------------------------------------------------------|
| Decimal shift                        | `0`     | `-3` puts the last three positions behind the point: `00793106` becomes `793.106` |
| Transition start                     | `9.2`   | pointer value from which the digit before the pointers counts as turning     |
| Extended resolution                  | off     | adds the fraction of the last position as one more decimal                   |
| Ignore leading unreadable positions  | off     | leading N are dropped instead of failing                                     |
| Last digit turns continuously        | off     | for meters whose roll before the first pointer turns along instead of jumping |

The sections plausibility and Home Assistant are explained in [Plausibility](plausibility.md) and [Home Assistant](home-assistant.md).

## Set the value by hand

After a meter swap, or when the check keeps rejecting a real value, set the current reading in the overview. It is published right away and becomes the new base of the plausibility check.
