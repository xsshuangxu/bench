Greater LA indoor play — first ad metro.
Bbox: Ventura – Antelope Valley – Orange County – Inland Empire basin.
File: la_indoor_operator.sql (71 rows). Upsert. Safe to re-run.
SQL Editor: paste the file. Do not use raw.githubusercontent.com.
You already ran the nationwide OSM indoor parts. This fills independents + official chain geo OSM missed.
Kill / reopen Here. No new IPA.
Refresh: python3 scripts/la_indoor.py && python3 scripts/merge_la_indoor.py
