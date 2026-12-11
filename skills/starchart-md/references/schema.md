# Chart JSON

One chart is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 80 characters | The headline, such as "The night we met". |
| `date` | yes | `YYYY-MM-DD` | years 1600 to 2400 | The day, in the place's local calendar. |
| `time` | yes | `HH:MM` | | The local clock time, 24 hours. |
| `timezone` | yes | text | | An IANA zone such as `Europe/Lisbon`, or an offset such as `+01:00`. The zone sets daylight saving for that date. |
| `place` | yes | object | | `name` (80 characters), `lat` and `lon` in decimal degrees. North and east are positive. |
| `dedication` | no | text | 160 characters | One short line under the title. |
| `dateLabel` | no | text | 60 characters | Replaces the printed date, for example a date in your own words. The sky still uses `date`. |
| `graticule` | no | `altaz`, `equatorial` or `none` | | Default `altaz`. Altitude rings and azimuth spokes, or an RA/Dec grid with the ecliptic. |
| `lines` | no | true or false | | Default `true`. Draw the constellation lines. |
| `names` | no | true or false | | Default `true`. Print the constellation names. |
| `starNames` | no | true or false | | Default `false`. Print the names of the brightest stars. |
| `milkyWay` | no | true or false | | Default `true`. Draw the Milky Way as a band of fine dots. |
| `theme` | no | theme id | | Default `observatory`. See [themes.md](themes.md). |
| `paper` | no | `a4`, `a3`, `letter`, `50x70` or `square` | | Default `a4`. Portrait. `square` is 30 x 30 cm. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error.

## How the chart reads

- The zenith is the centre. The horizon is the rim.
- North is at the top and east is on the left, as the sky looks when you hold the map over your head.
- Stars are sized by magnitude. The catalogue is the Yale Bright Star Catalogue down to magnitude 5.5.
- The chart shows stars and constellations. It leaves out the Moon and the planets.

## Example

```json
{
  "title": "The night we met",
  "dedication": "Under these stars, Mara and Elio began",
  "date": "2019-06-21",
  "time": "22:30",
  "timezone": "Europe/Lisbon",
  "place": { "name": "Vila Serena, Portugal", "lat": 41.55, "lon": -8.42 },
  "theme": "observatory",
  "paper": "a4"
}
```
