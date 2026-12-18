---
title: Configuration
description: Environment variables and settings file of meter-reader: settings.yaml, settings.default.yaml, scheduler, MQTT, storage and model versions explained.
order: 20
slug: configuration
section: Setup
---

meter-reader has two levels. Environment variables only carry what has to be known before the first visit, like the config folder and the login. Everything else is set in the web UI and stored in `settings.yaml` in the config folder.

## Environment variables

| Name                                    | Default                                     | Description                                                                              |
|-----------------------------------------|---------------------------------------------|------------------------------------------------------------------------------------------|
| `METER_READER_CONFIG_PATH`              | `./config` (in the image `/var/www/config`) | folder for settings, history, models and pictures                                        |
| `METER_READER_AUTH_PASSWORD`            | empty                                       | password for HTTP basic auth of the web UI; empty means no login                         |
| `METER_READER_AUTH_USERNAME`            | `admin`                                     | user name for the login                                                                  |
| `METER_READER_LOG_LEVEL`                | `info`                                      | `debug`, `info`, `warn` or `error`                                                       |
| `METER_READER_MODELS_DOWNLOAD_ON_START` | `true`                                      | download missing models on start                                                         |
| `METER_READER_GITHUB_TOKEN`             | empty                                       | token for the GitHub API, raises the limit of 60 requests per hour; needs no permissions |
| `PORT`                                  | `40190`                                     | port of the HTTP server                                                                  |
| `TZ`                                    | `UTC`                                       | time zone of log and display in the container                                            |

## Setup wizard

As long as there is no `settings.yaml` in the config folder, every page leads to the setup wizard. It asks in five steps:

1. **Welcome**: what is set up and where the file is stored.
2. **Home Assistant**: MQTT broker, user, password and discovery. **Test connection** connects to the broker once and sends nothing. With an empty broker MQTT stays off.
3. **Storage**: how long readings and how many pictures are kept.
4. **Models**: automatic updates, check interval and how many older versions are kept.
5. **Start**: whether the meters are read on their interval.

**Finish setup** writes `settings.yaml` and takes you to your first meter. Until then the scheduler and MQTT are off.

On the page **System**, **Run the setup wizard again** starts the wizard once more. It then shows the current settings, and **Cancel** goes back without a change. Meters, readings and pictures stay as they are.

## Settings file

The web UI writes all settings to `settings.yaml`. You can edit the file by hand too; comments are kept when it is saved. Restart the container after a change by hand.

Every value missing in `settings.yaml` comes from `settings.default.yaml`. That file is part of the app and describes all values with comments. On the first save `settings.yaml` starts as a copy of it, so the descriptions are right in your file.

So a short `settings.yaml` is enough, for example:

```yaml
general:
  schedulerEnabled: true
mqtt:
  enabled: true
  url: mqtt://homeassistant.local:1883
  username: meter-reader
  password: secret
meters:
  - id: water
    name: Water meter
    kind: water
    source:
      url: http://192.168.1.50:8081/
```

### Sections of the file

| Section         | Content                                                                                | In the UI      |
|-----------------|----------------------------------------------------------------------------------------|----------------|
| `general`       | scheduler (`schedulerEnabled`), retention of readings and pictures                     | System         |
| `mqtt`          | broker, login, client id, topics and discovery                                         | Home Assistant |
| `models`        | repository, check interval, automatic updates, older versions and the file per type    | Models         |
| `kinds`         | unit, icon, device class and largest change per kind of meter                          | file only      |
| `meterDefaults` | template for every meter; `value` and `plausibility` apply to every register           | file only      |
| `meters`        | the meters with camera, picture, regions, recognition, registers and Home Assistant    | Meters         |

### General

| Key                        | Default | Description                                                                                         |
|----------------------------|---------|-----------------------------------------------------------------------------------------------------|
| `general.schedulerEnabled` | `false` | read meters on their interval; off reads on request only, by button or MQTT. The wizard turns it on |
| `general.imagesKept`       | `100`   | pictures per meter; when the number is reached, the oldest is deleted. `0` keeps no pictures        |

### MQTT

| Key                     | Default                | Description                                                        |
|-------------------------|------------------------|--------------------------------------------------------------------|
| `mqtt.enabled`          | `false`                | connect to the broker                                              |
| `mqtt.url`              | empty                  | `mqtt://host:1883` or `mqtts://host:8883`                          |
| `mqtt.username`         | empty                  | user at the broker                                                 |
| `mqtt.password`         | empty                  | password, stored in plain text in the file                         |
| `mqtt.clientId`         | `meter-reader`         | must be unique at the broker                                       |
| `mqtt.baseTopic`        | `meter-reader`         | values, states and commands live below it                          |
| `mqtt.discoveryEnabled` | `true`                 | create the entities in Home Assistant                              |
| `mqtt.discoveryPrefix`  | `homeassistant`        | prefix of the discovery topics                                     |
| `mqtt.statusTopic`      | `homeassistant/status` | when Home Assistant reports `online` here, discovery is sent again |
| `mqtt.retain`           | `true`                 | the broker keeps the last state                                    |

### Models

| Key                         | Default                        | Description                                                              |
|-----------------------------|--------------------------------|--------------------------------------------------------------------------|
| `models.repository`         | `jomjol/AI-on-the-edge-device` | GitHub repository of the models                                          |
| `models.branch`             | `main`                         | branch of the repository                                                 |
| `models.path`               | `sd-card/config`               | folder with the `.tflite` files                                          |
| `models.checkIntervalHours` | `24`                           | hours between two checks for new versions                                |
| `models.autoUpdate`         | `false`                        | install newer versions on their own                                      |
| `models.keepVersions`       | `2`                            | older versions per type kept on disk; `0` deletes them                   |
| `models.selections.<type>`  | see the file                   | `source` (`catalog` or `url`), `file`, `url` and `pinned` per model type |

The values of a meter are described one by one in `meterDefaults` of `settings.default.yaml`; in the UI you find them in [Set up a meter](meters.md).

## Storage and retention

Pictures and readings rotate, nothing grows without limit:

- Every reading stores the camera picture and the processed picture in `images/<meter>/`. When there are more than `general.imagesKept`, the oldest pair is deleted. You set this in the wizard and on the page System.
- Readings older than the meter's `historyDays` are deleted from the database once per hour, together with their pictures. The default is 30 days, 3 to 365 are allowed. You set it per meter in its settings under **General**.

## Database

`meter-reader.sqlite` is a SQLite database, built into Node.js. It holds what changes with every reading and therefore does not belong in the settings file:

- the history: time, status, value, recognized text, rate, error and the result of every region,
- the last accepted value per meter, which the plausibility check compares with,
- the discovery topics sent last, so entities that are gone disappear from Home Assistant.

Without the database history and comparison value are gone. The next reading counts as the starting value again.

## Behind a reverse proxy

meter-reader needs no path prefix and no special headers. Point a domain at port `40190`, for example with Nginx Proxy Manager, and set `METER_READER_AUTH_PASSWORD` if the UI can be reached from outside your network.
