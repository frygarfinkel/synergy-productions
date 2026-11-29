#!/bin/bash
# Mac/Linux: double-click (or run `bash start_tracker.command`). Starts the tracker and opens your browser.
cd "$(dirname "$0")"
python3 -m pip install -q -r requirements.txt || { echo "Install Python 3 from python.org first."; read -p "Press Enter"; exit 1; }
( sleep 2; (open http://127.0.0.1:5000 || xdg-open http://127.0.0.1:5000) >/dev/null 2>&1 ) &
echo "Tracker running at http://127.0.0.1:5000  -  close this window (or press Ctrl+C) to stop."
python3 -m tracker.app
