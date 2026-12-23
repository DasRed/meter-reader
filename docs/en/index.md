---
title: Overview
description: meter-reader reads water, gas, heat and power meters from camera pictures with the models of AI-on-the-edge and sends the values to Home Assistant via MQTT.
order: 0
section: Getting started
---

## What is meter-reader?

meter-reader reads analog meters from a camera picture. The camera, for example an ESP32-CAM with ESPHome, only delivers a photo over HTTP. Everything else happens in the container: turning and adjusting the picture, recognising every digit roll and pointer with the TFLite models of [AI-on-the-edge](https://github.com/jomjol/AI-on-the-edge-device), checking the value for plausibility and sending it to Home Assistant via MQTT discovery.

You set everything in the web UI, down to the last detail:

- **Meters**: as many as you like, each with its own camera URL, interval, picture adjustments and Home Assistant entities.
- **Registers**: a meter can have several rows of digits, for example high and low tariff of a heating meter; each is read from the same picture, checked on its own and sent as its own sensor.
- **Picture and regions**: rotate in tenths of a degree, mirror and boxes for digits and pointers drawn right on the current camera picture, with a live preview of the recognition.
- **Image adjustments**: brightness, contrast, gamma, saturation, sharpness, grayscale, invert, auto contrast and contrast per region.
- **Alignment**: reference marks that move and turn every picture before reading when the camera shifted a little.
- **Models**: digits and pointers, version of your choice, hint on new versions, update per click or automatically.
- **Plausibility**: rising values only, largest change per minute or absolute, jitter filter, filling unreadable positions.
- **Home Assistant**: entities for value, raw value, consumption per minute, status, error, last reading, picture and a button to read now.

## Why I replaced AI-on-the-edge

On the ESP32-CAM, AI-on-the-edge does everything at once: picture, image processing, recognition with TensorFlow Lite, web UI and MQTT – on a microcontroller with a few megabytes of memory. That kept the little chip constantly busy, and for me it never ran really reliably. The models themselves are good, so meter-reader keeps using them – just on the server.

- **The camera stays dumb**: ESPHome serves a snapshot over HTTP and switches the flash – nothing more
- **Traceable**: every reading is kept with its picture in the history, so a wrong value can be explained by its image
- **One container for all meters**: water, gas, heat or electricity, each with its own camera and interval
- Years ago I failed with ai-digit to train a network for meter digits myself. This time I use the trained models of AI-on-the-edge

## Who is it for?

For anyone who wants a meter without a smart meter interface in Home Assistant and prefers to keep the camera dumb. Recognition runs on the server instead of the microcontroller, pictures and history stay traceable and one container reads several meters.

## How it works

1. On every interval meter-reader fetches the picture from the snapshot URL.
2. The picture is turned, mirrored, aligned with the references and adjusted.
3. Every region is cut out, scaled to the input of the model and recognised.
4. The positions of every register become one number; a roll between two digits is decided by the next lower position, as in AI-on-the-edge.
5. The plausibility check compares every register with its last value and rejects outliers.
6. Value, status and picture go to Home Assistant via MQTT, the reading and its pictures go to the history.

All data lives in one config folder: `settings.yaml`, the SQLite database with the history, the models, the references and the pictures.

## Status

In use on a water meter with an ESP32-CAM and ESPHome. The image is built on every release to `ghcr.io/dasred/meter-reader`, for `linux/amd64` and `linux/arm64`. The models belong to AI-on-the-edge and are downloaded from GitHub at runtime.

## Next

1. [Installation](installation.md)
2. [Configuration](configuration.md)
3. [Set up the camera](camera.md)
4. [Set up a meter](meters.md)
5. [Picture and regions](regions.md)
6. [Models](models.md)
7. [Plausibility](plausibility.md)
8. [Home Assistant](home-assistant.md)
