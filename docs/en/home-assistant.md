---
title: Home Assistant
description: Connect meter-reader to Home Assistant via MQTT discovery: broker, entities and their ids, topics, energy dashboard and how to move over from AI-on-the-edge.
order: 80
slug: home-assistant
section: Usage
---

meter-reader creates its entities in Home Assistant on its own through [MQTT discovery](https://www.home-assistant.io/integrations/mqtt/#mqtt-discovery). You need a broker, for example the Mosquitto add-on, and the MQTT integration in Home Assistant.

## Connect the broker

You enter the broker already in the setup wizard, where you can also test the connection. Later you change it on the page **Home Assistant**:

| Setting           | Default                | Description                                                              |
|-------------------|------------------------|--------------------------------------------------------------------------|
| Broker            | empty                  | `mqtt://host:1883` or `mqtts://host:8883`                                |
| Username          | empty                  | user at the broker, with the Mosquitto add-on a Home Assistant user      |
| Password          | empty                  | leave empty to keep the stored one                                       |
| Client id         | `meter-reader`         | must be unique at the broker                                             |
| MQTT discovery    | on                     | creates the entities in Home Assistant                                   |
| Discovery prefix  | `homeassistant`        | as in the MQTT integration                                               |
| Status topic      | `homeassistant/status` | when Home Assistant reports `online` here, discovery is sent again       |
| Base topic        | `meter-reader`         | states, availability and commands live below it                         |
| Retain            | on                     | the broker keeps the last state for new subscribers                      |

After saving, meter-reader connects right away. The page and `/api/health` show whether the connection is up.

## Entities

Every meter becomes a device. Every [register](meters.md) adds three entities, `<entity>` is the entity id of the register without the ending `_value`:

| Entity                      | Content                                                      |
|-----------------------------|--------------------------------------------------------------|
| `sensor.<entity>_value`     | accepted value with unit, device class and state class       |
| `sensor.<entity>_raw`       | last text read, rejected values included (diagnostic)        |
| `sensor.<entity>_rate`      | consumption per minute                                       |

Once per meter there are also these. `<id>` is the `<entity>` of the register for a meter with one register, and the meter's id with `_` instead of `-` for several registers, e.g. `sensor.heizstromzaehler_status`:

| Entity                      | Content                                                      |
|-----------------------------|--------------------------------------------------------------|
| `sensor.<id>_status`        | `ok`, `rejected`, `error` or `manual`, the worst of all registers (diagnostic) |
| `sensor.<id>_error`         | reason of an error or rejection, per register (diagnostic)   |
| `sensor.<id>_last_reading`  | time of the last reading (diagnostic)                        |
| `button.<id>_read`          | read now                                                     |
| `image.<id>`                | processed picture of the last reading, can be switched off   |

The page Home Assistant lists the ids of all meters. In the settings of a meter, section Home Assistant, you set unit, device class, state class, icon and precision for all registers, and the entity id of the value sensor at each register.

Every register is a sensor of its own with state class `total_increasing`. So high and low tariff go into the energy dashboard separately, get their own utility meters, or are added up in a template sensor. With several registers the sensors are named after the register, for example "Heating High tariff".

> [!IMPORTANT]
> Home Assistant uses the entity id only when it creates the entity. If an entity with the same id exists, for example from AI-on-the-edge, Home Assistant appends `_2`. Remove or rename the old entity first if the new one should take over its id.

## Moving over from AI-on-the-edge

To keep statistics, utility meters and the energy dashboard running:

1. In Home Assistant rename the old entity, e.g. `sensor.wasserzahler_value` to `sensor.wasserzahler_value_old`.
2. In meter-reader enter the entity id `wasserzahler_value` at the register of the meter and save.
3. On the page Home Assistant press **Send discovery again**. The new entity gets the freed id.
4. Set the meter reading by hand in the overview, so the plausibility check has a base.

Utility meters and the energy dashboard point at the entity id and continue with the values of meter-reader. For the energy dashboard the sensor needs the state class `total_increasing` and a fitting device class (`water`, `gas` or `energy`).

## Topics

| Topic                                 | Content                                                  |
|---------------------------------------|----------------------------------------------------------|
| `meter-reader/availability`           | `online` or `offline` (last will)                        |
| `meter-reader/<id>/<register>/value`  | accepted value of the register as number                 |
| `meter-reader/<id>/<register>/state`  | JSON with text, status, error, rate, value and time      |
| `meter-reader/<id>/state`             | JSON with status, error and time of the whole reading    |
| `meter-reader/<id>/image`             | JPEG of the last reading                                 |
| `meter-reader/<id>/read`              | `PRESS` starts a reading                                 |

`<register>` is the id of the register, `value` for the first one. When a meter or a register is deleted, meter-reader also removes its entities from Home Assistant.
