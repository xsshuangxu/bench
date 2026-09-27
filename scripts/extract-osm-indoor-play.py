#!/usr/bin/env python3
"""Ops entry: US indoor play / trampoline from Geofabrik PBFs."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from indoor_play import main

if __name__ == "__main__":
    main()
