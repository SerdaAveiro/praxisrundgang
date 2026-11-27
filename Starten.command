#!/bin/bash
# Startet den virtuellen Praxisrundgang auf diesem Mac und öffnet ihn im Browser.
# Doppelklicken genügt. Zum Beenden das Terminal-Fenster schließen.
cd "$(dirname "$0")" || exit 1
PORT=8765
echo ""
echo "Virtueller Praxisrundgang"
echo "Adresse: http://localhost:$PORT"
echo "Zum Beenden dieses Fenster schließen."
echo ""
( sleep 1; open "http://localhost:$PORT" ) &
python3 -m http.server "$PORT" --bind 127.0.0.1
