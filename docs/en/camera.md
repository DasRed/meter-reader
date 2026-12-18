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
2. Choose **New Device**, give it a name such as `meter-camera` and pick ESP32 as type. The name has to match `name` under `substitutions`.
3. The first install goes over USB: connect the ESP32-CAM with the adapter and choose **Install** and **Plug into this computer** in the Device Builder. On the AI-Thinker board GPIO0 has to be on GND while powering up; the programming board does that with its button.
4. All later updates go over Wi-Fi (OTA).

### Configuration

Replace the YAML of the device with this template. Under `substitutions` at the top you set name, resolution, picture quality and flash; nothing below needs a change.

```yaml
# ESPHome configuration: ESP32-CAM (AI-Thinker) at the meter.
# Delivers pictures only: snapshot with flash on port 8081, live stream on port 8080.
# meter-reader does the recognition.

substitutions:
  name: meter-camera
  friendly_name: Meter camera
  resolution: 1600x1200  # 800x600 is enough for large digits and needs less memory
  jpeg_quality: "6"      # 6 = best quality, 63 = worst
  capture_delay: 2s      # wait after flash on until the picture
  flash_default: "27"    # flash brightness in %, 0 = off

esphome:
  name: ${name}
  friendly_name: ${friendly_name}
  min_version: 2026.11.0 # needed for capture_delay and on_capture_*

esp32:
  board: esp32cam
  framework:
    type: esp-idf

# The AI-Thinker has 4 MB PSRAM (quad). The camera keeps its frame buffer there.
psram:
  mode: quad
  speed: 40MHz           # conservative, stability before speed

logger:
  level: INFO

api:
  encryption:
    key: !secret meter_camera_api_key

ota:
  - platform: esphome
    encryption: {}       # uses the same key as the API

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password
  power_save_mode: none  # no modem sleep, steadier connection
  # A fixed IP is handy for meter-reader. A DHCP reservation in the router works too.
  # manual_ip:
  #   static_ip: 192.168.1.50
  #   gateway: 192.168.1.1
  #   subnet: 255.255.255.0
  #   dns1: 192.168.1.1
  ap:
    ssid: "${name} Fallback"
    password: !secret meter_camera_ap_password

captive_portal:

# ---------------------------------------------------------------- camera
i2c:
  - id: camera_i2c
    sda: GPIO26
    scl: GPIO27
    scan: false

esp32_camera:
  id: cam
  name: Camera
  i2c_id: camera_i2c
  external_clock:
    pin: GPIO0
    frequency: 20MHz
  data_pins: [GPIO5, GPIO18, GPIO19, GPIO21, GPIO36, GPIO39, GPIO34, GPIO35]
  vsync_pin: GPIO25
  href_pin: GPIO23
  pixel_clock_pin: GPIO22
  power_down_pin: GPIO32

  resolution: ${resolution}
  jpeg_quality: ${jpeg_quality}
  frame_buffer_count: 1
  frame_buffer_location: PSRAM
  max_framerate: 5 fps
  idle_framerate: 0.1 fps

  # Flash only for single pictures (snapshot port, picture in Home Assistant):
  # on, wait until the exposure has settled, take the picture, off.
  capture_delay: ${capture_delay}
  on_capture_start:
    - if:
        condition:
          lambda: 'return id(flash_brightness).state > 0;'
        then:
          - light.turn_on:
              id: flash
              brightness: !lambda 'return id(flash_brightness).state / 100.0f;'
              transition_length: 0s
  on_capture_end:
    - light.turn_off:
        id: flash
        transition_length: 0s

esp32_camera_web_server:
  - port: 8080
    mode: stream         # live picture for aiming (no flash)
  - port: 8081
    mode: snapshot       # single picture with flash, fetched by meter-reader

# ---------------------------------------------------------------- flash LED
output:
  - platform: ledc
    id: flash_output
    pin: GPIO4
    channel: 2           # channels 0/1 are used by the camera clock

light:
  - platform: monochromatic
    id: flash
    name: Flash
    output: flash_output
    restore_mode: ALWAYS_OFF
    default_transition_length: 0s

number:
  - platform: template
    id: flash_brightness
    name: Snapshot flash brightness
    icon: mdi:flash
    entity_category: config
    unit_of_measurement: "%"
    min_value: 0
    max_value: 100
    step: 5
    initial_value: ${flash_default}
    restore_value: true
    optimistic: true

# Red LED on the back (GPIO33, inverted) shows Wi-Fi and API problems
status_led:
  pin:
    number: GPIO33
    inverted: true

# ---------------------------------------------------------------- diagnostics
# Helps with instability: the reset reason shows a brownout, for example, right away.
debug:
  update_interval: 60s

text_sensor:
  - platform: debug
    reset_reason:
      name: Reset reason
  - platform: wifi_info
    ip_address:
      name: IP address

sensor:
  - platform: wifi_signal
    name: Wi-Fi signal
    update_interval: 60s
  - platform: uptime
    name: Uptime
  - platform: debug
    free:
      name: Free heap
    block:
      name: Largest free block

button:
  - platform: restart
    name: Restart
  - platform: safe_mode
    name: Restart (safe mode)
```

The values for `!secret` live in the `secrets.yaml` of the Device Builder (**Secrets** at the top right):

```yaml
wifi_ssid: "MyWiFi"
wifi_password: "secret"
meter_camera_api_key: "…"        # 32 bytes base64, for example: openssl rand -base64 32
meter_camera_ap_password: "atleast8"
```

When you create the device in the Device Builder, it generates the API key itself and writes it into the YAML. You can keep that one.

### What the configuration does

- **Two ports**: `http://<camera-ip>:8080/` serves a live stream without flash. Open it in the browser while you aim and focus the camera. On port 8081 every request returns a single picture with flash. That is the URL for meter-reader: `http://<camera-ip>:8081/`.
- **Flash per picture**: `on_capture_start` turns the LED on, `capture_delay` waits until the exposure has settled, `on_capture_end` turns it off again. The LED only lights for a few seconds per reading and does not get hot.
- **Flash brightness without reflashing**: the entity **Snapshot flash brightness** shows up in Home Assistant under configuration. Set the brightness there in steps of 5 %, 0 turns the flash off. The value survives a restart. `flash_default` is only the start value on the first flash.
- **PSRAM and frame buffer**: at 1600×1200 a picture does not fit into the internal memory. `frame_buffer_location: PSRAM` and a single buffer keep the camera stable. `speed: 40MHz` is slower than possible but more reliable.
- **LEDC channel 2**: the camera uses channels 0 and 1 for its clock. Without `channel: 2` the flash flickers or the picture stays black.
- **Wi-Fi**: `power_save_mode: none` keeps the connection awake so meter-reader reaches the camera at any time. If it finds no Wi-Fi, it opens the fallback hotspot `<name> Fallback` after a minute, where you set the credentials again.
- **Fixed address**: meter-reader calls the camera by its IP. Give it a fixed address, either with `manual_ip` or as a DHCP reservation in the router.
- **Status LED**: the red LED on the back blinks while Wi-Fi or API are not connected.
- **Diagnostics**: **Reset reason**, **Wi-Fi signal**, **Uptime**, **Free heap** and **Largest free block** appear as entities in Home Assistant. If the uptime keeps dropping to zero and the reset reason reports a brownout, the power supply is too weak. If the free memory keeps shrinking, a smaller resolution helps.
- **Restart buttons**: **Restart** restarts the camera, **Restart (safe mode)** starts without camera and flash, only with Wi-Fi and OTA. That helps when a configuration keeps crashing the camera.

> [!NOTE]
> `capture_delay`, `on_capture_start` and `on_capture_end` exist from ESPHome 2026.11 on. With `min_version` the Device Builder stops on an older version with a clear message. Then update the add-on.

Configuration tips:

- **Flash brightness**: start with 25 to 30 %. Full power makes the LED hot and strengthens reflections.
- **Exposure**: if the flash is the only light, `aec_mode: manual` with a fixed `aec_value` gives more even pictures than the automatic. Try values between 200 and 600. Then you can lower `capture_delay` to 500 ms.
- **Resolution**: 1600×1200 gives the most pixels per digit. If the camera does not start with it, PSRAM or power is missing. 800×600 is enough when the counter fills a large part of the picture.
- **Picture quality**: `jpeg_quality: "6"` gives the sharpest edges. If memory runs short, use 10 to 12.
- **Rotate and mirror** in meter-reader. `vertical_flip` and `horizontal_mirror` in ESPHome work too but are not needed.

Home Assistant finds the camera after flashing and adds the device with camera, flash and the diagnostic entities. meter-reader only needs the snapshot URL of it.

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
