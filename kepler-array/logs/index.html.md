# Correlator Telemetry & FITS Logs — Kepler Array

RAW VLBI FRINGE RESIDUALS & FITS 4.0 HEADERS

# Correlator Telemetry Logs

Unwrapped 140-character correlator diagnostics and canonical FITS observation headers published alongside machine-readable Markdown twins at /logs/index.html.md and /llms.txt.

## FX Correlator Fringe-Fit Stream (KPL-442c · MJD 61386)

```
2026-12-12T04:12:00.125Z [FX-CORE-01] SRC=KPL-442c RA=19h01m27.98s DEC=+39d16m48.2s BASELINE=ANT01-ANT64(16.412km) FREQ=8420.00MHz DELAY=+412.084ns RATE=-0.018mHz SNR=19.42 LOCK=OK
2026-12-12T04:12:04.125Z [FX-CORE-02] SRC=KPL-442c RA=19h01m27.98s DEC=+39d16m48.2s BASELINE=ANT04-ANT58(14.887km) FREQ=8420.00MHz DELAY=+378.912ns RATE=-0.015mHz SNR=18.96 LOCK=OK
2026-12-12T04:12:08.125Z [FX-CORE-03] SRC=KPL-442c RA=19h01m27.98s DEC=+39d16m48.2s BASELINE=ANT09-ANT44(11.204km) FREQ=8420.00MHz DELAY=+284.510ns RATE=-0.011mHz SNR=21.14 LOCK=OK
2026-12-12T04:12:12.125Z [RFI-EXCISE] BAND=X-8.4GHz CHANNELS=4096 FLAGGED=0.41% TSYS_MEDIAN=21.38K PWV=0.62mm PHASE_RMS=8.7deg STOKES=RR,LL,RL,LR INTEGRATED_FLUX=0.184mJy/beam
2026-12-12T04:12:16.125Z [TRANSIT-DET] TARGET=KPL-442c PHASE=-0.0004 INGRESS_RESIDUAL=+0.8s DEPTH=418.2ppm SIGMA=19.44 EPHEMERIS_HASH=sha256:8f41c09e2a7d ARCHIVE_STATUS=PUBLISHED
```

## FITS 4.0 Visibility Header

```
SIMPLE  =                    T / Standard FITS 4.0 visibility cube emitted by Kepler Array Chajnantor FX Correlator Pipeline v4.8.2 (IAU Station X94)
BITPIX  =                  -32 / IEEE 32-bit floating-point calibrated visibility amplitudes and phase residuals across 2016 active baselines
TELESCOP= 'KEPLER-ARRAY-64'    / 64 x 12m cryogenic phased radio interferometer on Chajnantor Plateau (Alt 5058.4 m, Lat -23.0234, Lon -67.7538)
OBJECT  = 'KPL-442c'           / Phase-referenced habitable-zone K-dwarf exoplanet transit campaign; 14 stacked epochs, continuum subtracted
CRVAL1  =     285.366583333333 / Right Ascension J2000.0 phase center in decimal degrees (19h 01m 27.98s) tied to ICRF3 quasar J1905+3948
BUNIT   = 'JY/BEAM '           / Synthesized beam 0.45 x 0.41 arcsec PA +14.2 deg; Briggs robust=0.5 weighting; RMS noise 0.000184 Jy/beam
```

## Recent Bandpass & Atmospheric Calibration Scans

| SCAN ID | CALIBRATOR | BAND | PHASE RMS | RFI FLAGGED |
| --- | --- | --- | --- | --- |
| KA-261212-01 | J1905+3948 | X-Band 8.4 GHz | 8.7 deg | 0.41% |
| KA-261212-02 | 3C 286 | L-Band 1.42 GHz | 5.2 deg | 1.18% |
| KA-261212-03 | J1427-4206 | Ka-Band 32.0 GHz | 13.4 deg | 0.09% |
