---
title: Models
description: Which TFLite models of AI-on-the-edge meter-reader uses, how to pick versions, check for updates, update automatically or load your own model by URL.
order: 60
slug: models
section: Usage
---

meter-reader uses the trained models of [AI-on-the-edge](https://github.com/jomjol/AI-on-the-edge-device). They are not shipped with the image but downloaded on start and on every selection from the folder `sd-card/config` of the repository and stored under `models/` in the config folder. They run in a TFLite interpreter written in pure TypeScript, without native libraries.

## Types

| Type           | For      | Result                               | Note                                            |
|----------------|----------|--------------------------------------|-------------------------------------------------|
| `dig-class100` | digits   | tenths of a digit, e.g. `7.1`        | default, most robust with half-turned rolls     |
| `dig-cont`     | digits   | continuous value with confidence     | uses the confidence threshold, unsure becomes N |
| `dig-class11`  | digits   | whole digits or N between two digits | oldest model, whole positions only              |
| `ana-cont`     | pointers | angle as sine and cosine, continuous | default for pointers                            |
| `ana-class100` | pointers | tenths of a turn                     | currently not in the repository, own URL only   |

Which model a meter uses is set in its settings under recognition. The version applies to all meters.

## Page models

For every type a card shows the file and version in use, whether it is installed, the newest version in the repository and the input size of the model. If there is a newer version, **Update available** appears with a button to install it.

Under **Choose another version** you can

- install any version of the repository, older ones included; versions that are still on disk are marked **on disk** and need no download,
- or load your own TFLite file by URL. It needs the same inputs and outputs as the models of AI-on-the-edge.

A version you choose there that is not the newest is **pinned**: the automatic update does not replace it. Installing the newest version again removes the pin.

Before saving, meter-reader checks that the interpreter can read the file. If it cannot, or the download fails, the previous version stays active.

## Older versions

After an update or a switch the previous file stays on disk. **Older versions kept per type** sets how many older versions per type are kept (default 2, key `models.keepVersions`). Beyond that meter-reader deletes the oldest files; `0` deletes old versions right away. So you can go back after a failed update without a download.

## Updates

| Setting                      | Default                        | Description                                                  |
|------------------------------|--------------------------------|--------------------------------------------------------------|
| Update automatically         | off                            | installs newer versions on its own when the check finds them |
| Hours between checks         | `24`                           | how often the repository is checked                          |
| Older versions kept per type | `2`                            | how many older files per type stay on disk                   |
| Repository                   | `jomjol/AI-on-the-edge-device` | GitHub repository of the models                              |
| Branch                       | `main`                         | branch in the repository                                     |
| Folder                       | `sd-card/config`               | folder with the `.tflite` files                              |

**Check for updates** checks right away. Without a token the GitHub API allows 60 requests per hour; for frequent checks set `METER_READER_GITHUB_TOKEN`, see [Configuration](configuration.md).

> [!NOTE]
> A new model does not automatically read better. After an update, check the next readings in the overview of the meter.
