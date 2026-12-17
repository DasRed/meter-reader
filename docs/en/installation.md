---
title: Installation
description: Run meter-reader as a Docker container with docker run or Compose, with the config folder as volume, the port, the health check and an optional login.
order: 10
slug: installation
section: Setup
---

## Image

The image is in the GitHub Container Registry, for `linux/amd64` and `linux/arm64`:

```text
ghcr.io/dasred/meter-reader
```

Available tags: `latest`, `<major>` (e.g. `1`), `<major>.<minor>` and the full version. For lasting installations the major tag is the best choice.

## Requirements

- A camera that delivers a JPEG over HTTP, for example an ESP32-CAM with ESPHome. See [Set up the camera](camera.md).
- For Home Assistant an MQTT broker, for example the Mosquitto add-on, with the MQTT integration in Home Assistant.
- Access to GitHub on the first start, so the models can be downloaded.

## Quick start

```bash
docker run -d --name meter-reader \
  -p 40190:40190 \
  -v ./config:/var/www/config \
  ghcr.io/dasred/meter-reader:1
```

Then open `http://localhost:40190`. On the first visit a wizard guides you through MQTT, storage, models and scheduler, see [Configuration](configuration.md#setup-wizard). After that you add your first meter, see [Set up a meter](meters.md).

Check that the server runs:

```bash
curl http://localhost:40190/api/health
```

Answer: `{"healthy":true,"mqtt":false,"version":"1.0.0"}`. `mqtt` tells whether the connection to the broker is up.

## Docker Compose

```yaml
services:
  meter-reader:
    image: ghcr.io/dasred/meter-reader:1
    container_name: meter-reader
    restart: unless-stopped
    ports:
      - '40190:40190'
    volumes:
      - ./config:/var/www/config
    environment:
      METER_READER_AUTH_PASSWORD: ${METER_READER_AUTH_PASSWORD}
      TZ: Europe/Berlin
```

The password belongs in an `.env` file next to `compose.yaml`, not into the file itself.

> [!IMPORTANT]
> Without `METER_READER_AUTH_PASSWORD` the web UI has no login. That is only fine inside a trusted network. From outside it belongs behind a reverse proxy with TLS.

## Config folder

Everything you set in the web UI ends up in the mounted folder:

| Path                    | Content                                                   |
|-------------------------|-----------------------------------------------------------|
| `settings.yaml`         | settings: meters, models, MQTT, storage and scheduler     |
| `settings.default.yaml` | defaults with description, a reference only               |
| `meter-reader.sqlite`   | history of the readings and last value per meter          |
| `models/`               | downloaded TFLite models                                  |
| `references/`           | cut-outs of the reference marks per meter                 |
| `images/`               | raw and processed pictures of the last readings           |

This folder is all you need for a backup. Passwords of cameras and broker are stored in plain text in `settings.yaml`, so protect the folder accordingly.

## Ports and endpoints

| Path                                   | Description                                      |
|----------------------------------------|--------------------------------------------------|
| `/`                                    | web UI                                           |
| `/api/health`                          | health check, without login                      |
| `/api/meters/<id>/snapshot?refresh=1`  | current camera picture of a meter                |

The container listens on port `40190`.
