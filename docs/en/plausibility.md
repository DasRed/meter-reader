---
title: Plausibility
description: How meter-reader spots misread values: rising values only, largest change per minute, jitter, unreadable positions and accepting a value after rejections.
order: 70
slug: plausibility
section: Usage
---

A meter only runs forward and not arbitrarily fast. The plausibility check compares every reading with the last accepted value and protects Home Assistant from outliers, caused by a reflection or a half-turned roll.

If a meter has several [registers](meters.md), meter-reader checks each one on its own with its own settings and its own last value. If one register is rejected, the value of the other is still accepted; the status of the reading is the worst of its registers.

## Settings

You find them in the settings of the meter, at the register.

| Setting                   | Default    | Description                                                                         |
|---------------------------|------------|-------------------------------------------------------------------------------------|
| Largest change            | `0.1`      | largest allowed change in the unit of the meter, `0` = no limit                     |
| Largest change per        | minute     | `minute` divides the change by the time passed, `absolute` compares directly        |
| Allow falling values      | off        | off: a lower value than the previous one is rejected                                |
| Jitter threshold          | `0`        | changes up to this many steps of the last decimal are ignored                       |
| Accept after rejections   | `0`        | a rejected value is accepted after it was read this often in a row                  |
| Previous value valid for  | `0`        | minutes after which the previous value is no longer used, `0` = always              |
| Fill unreadable positions | on         | unreadable positions (N) are taken from the previous value                          |

## Example water meter

A household rarely draws more than 30 litres per minute. For a meter in m³ that is `0.03` per minute; with some headroom a largest change of `0.1` per minute fits. Falling values stay off.

## What happens with an outlier?

- The reading gets the status **rejected** with the reason, Home Assistant keeps the last value.
- The history shows the value that was read and its picture.
- If the value is right after all, for example after a long pause with high consumption, set it by hand in the overview or use **Accept after rejections**: if meter-reader reads the same value several times in a row, it is accepted.

## Unreadable positions

If a model cannot read a position, it shows an `N`. With **Fill unreadable positions** meter-reader takes the digit at the same place from the last value, otherwise the reading fails. The leading zeros of a meter are often poorly lit; for those there is **Ignore leading unreadable positions** in the section value.
