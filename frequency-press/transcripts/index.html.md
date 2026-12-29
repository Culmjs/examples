# Annotated Transcript: S04E01 The Silent Reservoir

ANNOTATED TRANSCRIPT · S04E01 · 48 MIN · PUBLIC RECORD

# DRAWDOWN AT MILE MARKER 14

[Episode Archive](</examples/frequency-press/episodes>) [Climate Desk](</examples/frequency-press/episodes/#tag=climate>) [Submit Correction](</examples/frequency-press/pitch>)

BROADCAST CHAPTER MARKERS · 00:00 — 48:00

## Act I — 00:00:00 to 14:22:00: The Missing Gauge Readings

00:01:12 · MAREN LINDHOLM (HOST)

\[AMBIENT: 60-HERTZ SUBMERSIBLE PUMP HUM, GRAVEL CRUNCHING AT DAWN\] At five in the morning along Mile Marker 14, the canal gate reads closed on the state dashboard. Stand twenty feet north of the culvert, though, and you can feel the steel casing vibrating beneath your boots.

00:12:14 · DR. ELENA VANCE (HYDROLOGIST)

When seventeen telemetry stations drop offline inside a forty-minute window, that is not lightning and that is not a battery cycle. Every single logger on that feeder line had its cellular modem polled by an administrative override key.

VERIFIED QUOTE · TIMECODE 00:12:14

"Every single logger on that feeder line had its cellular modem polled by an administrative override key." — Dr. Elena Vance, Frequency Press S04E01 (00:12:14)

SWORN HEARING EXCERPT · TIMECODE 00:28:40

"The district never authorized a drawdown below 1,140 cubic feet per second. If those pumps ran on October 11, they ran without a permit." — Basin Hearing Room 4B, Exhibit EX-09 (00:28:40)

## FOIA Telemetry Extraction & Custody Timeline

Verbatim telemetry parser dump and embedded FOIA markdown packet returned under Oregon Public Records Request OR-2026-0411 (including original triple-backtick and quadruple-backtick notation).

````
# FOIA PACKET OR-2026-0411 · TELEMETRY OVERRIDE TIMELINE
2026-10-11T04:12:03Z  STATION=KLM-14  CMD=MODEM_SLEEP  ACTOR=ADMIN_KEY_09  STATUS=OK
2026-10-11T04:13:19Z  STATION=KLM-15  CMD=MODEM_SLEEP  ACTOR=ADMIN_KEY_09  STATUS=OK
2026-10-11T04:15:44Z  STATION=KLM-17  CMD=MODEM_SLEEP  ACTOR=ADMIN_KEY_09  STATUS=OK

Embedded inspector note (verbatim markdown excerpt with triple backticks):
```csv
station_id,baseline_cfs,observed_cfs,delta_pct
KLM-14,1142.0,618.4,-45.8
KLM-15,980.5,512.1,-47.8
KLM-17,844.2,409.6,-51.5
```
SHA-256: 9f4c2e8a1b7d0e6c5a3f11284e0d9b7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d
````

`````
CHAIN-OF-CUSTODY TAPE MANIFEST · REEL KLAMATH-S04E01
  Tape Speed:  15 IPS (Nagra IV-S, serial #740119)
  ADC Capture: 96,000 Hz / 24-bit PCM WAV
  Nested Fence Verification Sample:
````md
## Exhibit Wrapper
```json
{ "docket": "OR-2026-0411", "verified": true, "redactions": 2 }
```
````
  Verified-By: Frequency Press Engineering Desk · 2026-11-16T18:40:00Z
`````

## Primary FOIA & Courtroom Source Index

| EXHIBIT | AGENCY / CUSTODIAN | FILED | RELEASE | DOCUMENT DESCRIPTION |
| --- | --- | --- | --- | --- |
| EX-01 | OR Water Resources Dept. | 2026-10-14 | Unredacted | Hourly flow logs for Gauges KLM-14 through KLM-17 (Oct 1–20) |
| EX-02 | Bureau of Reclamation | 2026-10-16 | Partial (Ex. 6) | Modem override authentication audit trail for ADMIN_KEY_09 |
| EX-03 | Nevada Secretary of State | 2026-10-18 | Public Filing | Articles of Organization for Basin Crest Water Holdings LLC |
| EX-04 | Klamath County Clerk | 2026-10-21 | Unredacted | Senior water-rights transfer deeds #2026-11904 through #2026-11921 |
| EX-05 | Pacific Power Utility | 2026-10-23 | Verified Leak | Substation 7 nighttime load spikes matching 450 HP borehole pumps |
| EX-06 | USGS Oregon Water Center | 2026-10-25 | Public Data | Independent piezo well elevation curve (Basin Bench #22) |
| EX-07 | Oregon State Water Board | 2026-10-28 | Unredacted | Verbatim transcript of Hearing Room 4B emergency session |
| EX-08 | NOAA Satellite Archive | 2026-10-30 | Public Data | Thermal infrared pass confirming irrigated acreage on fallow parcels |
| EX-09 | Circuit Court Dist. 13 | 2026-11-02 | Court Order | Temporary restraining order halting unpermitted Mile Marker 14 pumping |
| EX-10 | USDA NRCS SNOTEL | 2026-11-05 | Public Data | Ten-year Cascade snow-water equivalent baseline comparison |
| EX-11 | OR Dept. of Justice | 2026-11-10 | Redacted (2p) | Civil investigative demand letter issued to Basin Crest Water Holdings |
| EX-12 | Frequency Press Lab | 2026-11-16 | Open Archive | Acoustic spectral comparison matching Nagra IV-S field recording to pump harmonics |
