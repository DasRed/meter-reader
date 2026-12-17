# meter-reader

Reads water, gas and electricity meters from camera pictures (e.g. an ESP32-CAM with ESPHome, snapshot per HTTP)
with the TFLite models of AI-on-the-edge and publishes the values to Home Assistant via MQTT discovery. Next.js 16
App Router (standalone), React 19, Tailwind 4, next-intl, port 40190. Public repository, MIT.

## Rules

- Follow Marco's code guidelines (4 spaces, single quotes, aligned `=` and object values, `@/` imports sorted by path,
  one component, class, interface or enum per file with `export default`, interfaces `…Interface` with sorted
  properties, explicit return types, no `private`, `=== false` instead of `!`, no `return await`, no nested
  ternaries, no `.then()` chains, max 500 lines per file).
- Never commit or push without Marco's explicit OK. No changes to Home Assistant or devices without his OK.
- Configuration of the container only via `env()` with prefix `METER_READER_` and a default, documented in
  `.env.example` and `docs/*/configuration.md`. Everything else is set in the web UI and stored in the config folder
  (`settings.yaml` with defaults and descriptions in `settings.default.yaml`, `meter-reader.sqlite`, `models/`,
  `images/`, `references/`). Without `settings.yaml` every page leads to the setup wizard (`/setup`).
- No native modules: the image is built for amd64 and arm64 in CI. TFLite runs in pure TypeScript
  (`src/service/tflite`), JPEG via `jpeg-js`, database via `node:sqlite`.
- UI texts only through `src/translation` (de, en): the key is the English text without a dot. Form labels and hints
  are keys of the namespace `field`. `test/translation` checks both languages. German uses „du“.
- Docs in `docs/de` and `docs/en` follow the docs contract of marco-starker.de; change them with the code.

## Commands

`npm run dev` (the scheduler is `general.schedulerEnabled` in `settings.yaml`, off until the wizard is done), `npm test` (typegen + tsc + oxlint +
vitest), `npm run build`.

## Recognition

- Pipeline: snapshot → rotate/mirror/fine rotation → alignment by references → adjustments → crop region → optional
  auto contrast per region (`normalizeRegions`) → model → `RegionClassifier` → `ValueComposer` →
  `PlausibilityChecker` → history and MQTT.
- Models: `dig-class100` (default, tenths of a digit), `dig-cont`, `dig-class11`, `ana-cont`, `ana-class100`; outputs
  100 (logits, softmaxed), 10, 11, 2 (sine/cosine of the pointer).

## Context

- Hosting: eros, container `meter-reader`. The first meter is the water meter (ESP32-CAM, ESPHome, picture upside
  down: rotation 180° plus 13°, 5 black and 3 red rolls).
- On unstable cameras think of the hardware first (power supply, brownout).
