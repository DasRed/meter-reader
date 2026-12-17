# meter-reader

Reads water, gas, heat and electricity meters from camera pictures and sends the values to Home Assistant. A camera
such as an ESP32-CAM with ESPHome only delivers a snapshot over HTTP; meter-reader turns and adjusts the picture,
reads every digit roll and pointer with the TFLite models of
[AI-on-the-edge](https://github.com/jomjol/AI-on-the-edge-device), checks the value for plausibility and publishes it
via MQTT discovery.

Everything is set in the web UI: cameras and intervals, picture adjustments, regions drawn on the live picture,
models with versions and automatic updates, plausibility rules and the Home Assistant entities. Settings, history,
models and pictures live in one config folder.

Documentation: https://www.marco-starker.de/en/projects/meter-reader/docs
(Deutsch: https://www.marco-starker.de/de/projekte/meter-reader/doku)

## Quick start

```sh
docker run -d --name meter-reader \
  -p 40190:40190 \
  -v ./config:/var/www/config \
  ghcr.io/dasred/meter-reader:1
```

Open `http://localhost:40190`. On the first visit a setup wizard asks for the MQTT broker (with a connection test),
the retention of pictures and readings, model updates and the scheduler, and writes `settings.yaml`. Then add a meter
with the snapshot URL of your camera and draw the regions of the digits. All settings and their defaults are described
in [settings.default.yaml](settings.default.yaml).

## Local development

Requires Node.js 26 and npm 11.

```sh
npm ci
cp .env.example .env
npm run dev
npm test
npm run build
```

Releases are created by semantic-release from Conventional Commits on `main`.

## License

[MIT](LICENSE). The models are downloaded from AI-on-the-edge at runtime and are not part of this repository.
