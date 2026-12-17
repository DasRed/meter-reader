---
title: Set up the camera
description: Prepare an ESP32-CAM for meter-reader: hardware, mounting, flash and snapshot URL with ESPHome via Home Assistant, with Tasmota or with AI-on-the-edge.
order: 30
slug: camera
section: Setup
---

meter-reader needs just one thing from the camera: a URL that returns a current JPEG on every request. The camera is not part of the container, you set it up once yourself. This page shows the way with an ESP32-CAM, the cheapest and most common choice. Any other camera with a snapshot URL works the same, for example an IP camera or a camera in Home Assistant behind a proxy.

## Hardware

- **ESP32-CAM (AI-Thinker)** with OV2640 camera and PSRAM. For the first flash you need a USB serial adapter or the matching programming board (ESP32-CAM-MB).
- **Power supply with 5 V and at least 2 A**, with a short cable that is not too thin. Most crashes of an ESP32-CAM are brownouts: the voltage drops for a moment when the flash turns on or the Wi-Fi sends.
- **A mount** that holds the camera firmly and straight above the counter, printed or home-made. The camera must not move between two pictures.
- Optionally an **external antenna** if the meter sits in the basement and the Wi-Fi is weak.

### Mounting

- Choose the distance so that the counter fills about a third to half of the picture width. At 1600×1200 pixels a digit should be at least 40 pixels wide.
- The lens of the OV2640 can be turned. For short distances turn it out a little until the digits are sharp. Loosen the glue on the thread carefully first.
- Point the camera as straight at the counter as possible. A slight tilt is fixed by the fine rotation in [Picture and regions](regions.md), a strong slant is not.
- If the flash reflects on the cover, diffuse light helps: baking paper or matt tape in front of the LED, or a camera tilted by a few degrees.

## Option 1: ESPHome via Home Assistant

This is the recommended way. ESPHome switches the flash on for every picture by itself, and you manage the device in the Home Assistant dashboard.

### Create the device

1. In Home Assistant install and start the add-on **ESPHome Device Builder**.
2. Choose **New Device**, give it a name such as `meter-camera` and pick ESP32 as type.
3. The first install goes over USB: connect the ESP32-CAM with the adapter and choose **Install** and **Plug into this computer** in the Device Builder. On the AI-Thinker board GPIO0 has to be on GND while powering up; the programming board does that with its button.
4. All later updates go over Wi-Fi (OTA).

### Configuration

Replace the YAML of the device with this template and adjust name and Wi-Fi:

```yaml
esphome:
  name: meter-camera

esp32:
  board: esp32cam

psram:

logger:

api:

ota:
  - platform: esphome

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password

i2c:
  - id: camera_i2c
    sda: GPIO26
    scl: GPIO27

# flash LED of the AI-Thinker board
output:
  - platform: ledc
    id: flash_led
    pin: GPIO4
    frequency: 5kHz

esp32_camera:
  name: Meter camera
  external_clock:
    pin: GPIO0
    frequency: 20MHz
  i2c_id: camera_i2c
  data_pins: [GPIO5, GPIO18, GPIO19, GPIO21, GPIO36, GPIO39, GPIO34, GPIO35]
  vsync_pin: GPIO25
  href_pin: GPIO23
  pixel_clock_pin: GPIO22
  power_down_pin: GPIO32
  resolution: 1600x1200
  jpeg_quality: 10
  idle_framerate: 0 fps
  # flash only for a single picture, with time for the exposure
  capture_delay: 2s
  on_capture_start:
    - output.set_level:
        id: flash_led
        level: 50%
  on_capture_end:
    - output.turn_off: flash_led

esp32_camera_web_server:
  - port: 8081
    mode: snapshot
```

The snapshot URL for meter-reader is then `http://<camera-ip>:8081/`.

> [!NOTE]
> `capture_delay`, `on_capture_start` and `on_capture_end` only exist in newer ESPHome versions. If the Device Builder reports them as unknown, update the add-on. With older versions you can define the flash LED as a `light` and keep it on at low level, which is worse for the LED though.

Configuration tips:

- **Flash brightness**: 50 % is usually enough. Full power makes the LED hot and strengthens reflections.
- **Exposure**: if the flash is the only light, `aec_mode: manual` with a fixed `aec_value` gives more even pictures than the automatic. Try values between 200 and 600.
- **Resolution**: 1600×1200 gives the most pixels per digit. If the camera does not start with it, PSRAM or power is missing.
- **Rotate and mirror** in meter-reader. `vertical_flip` and `horizontal_mirror` in ESPHome work too but are not needed.

Home Assistant finds the camera after flashing and adds a camera entity. meter-reader does not need it, but it does no harm either.

## Option 2: Tasmota

Tasmota has its own webcam firmware for the ESP32-CAM (`tasmota32-webcam`).

1. Flash it with the [Tasmota Web Installer](https://tasmota.github.io/install/) and pick the webcam variant.
2. Connect the device to your Wi-Fi and choose the module or template of the AI-Thinker board under **Configuration**.
3. Set resolution and orientation in the console, for example `WcResolution 13` for 1280×720 or higher values if your version knows them. `WcFlip 1` and `WcMirror 1` turn the picture.
4. The snapshot URL is usually `http://<camera-ip>/snapshot.jpg`, the stream runs on port 81. Check the address in the browser, it differs between versions.

> [!WARNING]
> Tasmota does not switch the flash on by itself for a picture. Without flash you need other, even light at the meter, or you use ESPHome.

## Option 3: device with AI-on-the-edge

If the ESP32-CAM already runs [AI-on-the-edge](https://github.com/jomjol/AI-on-the-edge-device), it can deliver the pictures for meter-reader, for example to compare both while moving over. The firmware serves a picture with flash at `http://<camera-ip>/capture_with_flashlight`. You no longer need the recognition on the device then.

## Check the URL

Before adding the meter in meter-reader, check the URL from the Docker host:

```bash
curl -o test.jpg http://192.168.1.50:8081/
```

The picture should be sharp, the digits well lit and without bright spots. Give the camera a fixed IP address in your router so that the URL stays the same.

> [!TIP]
> If the camera restarts often or returns errors, think of the hardware first: power supply, cable and Wi-Fi signal. On a voltage drop the ESPHome log shows `Brownout detector was triggered`.
