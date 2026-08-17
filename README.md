# Dehumidifier Card

Animated Home Assistant Lovelace card for tower-style dehumidifiers (AlecoAir
D14 Purify and similar `humidifier` entities with `device_class: dehumidifier`).

## Installation

Add this repository to HACS as a custom **Dashboard** repository and install it.

```yaml
type: custom:dehumidifier-card
entity: humidifier.mhl_purifier
name: AlecoAir D14 Purify
room: Dormitor
fan_entity: fan.mhl_purifier
ionizer_entity: switch.mhl_purifier_ionizer
child_lock_entity: switch.mhl_purifier_child_lock
countdown_entity: select.mhl_purifier_countdown
step: 5
```

The illustration is a tower silhouette (body, top handle, front digital display,
side vents, water tank strip) matching the real device's boxy, taller-than-wide
shape rather than a generic round dial. The display shows live room humidity;
the +/- row below sets the target. Air-swirl lines animate above the vents while
dehumidifying.

Only `entity` is required — `fan_entity`, `ionizer_entity`, `child_lock_entity`
and `countdown_entity` are optional and simply don't render their row if omitted.

## License

MIT
