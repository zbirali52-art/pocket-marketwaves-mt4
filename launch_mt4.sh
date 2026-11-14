#!/bin/bash
export WINEPREFIX="/home/zab/.wine_mt4"
export DISPLAY="${DISPLAY:-:0.0}"
cd "/home/zab/.wine_mt4/drive_c/Program Files (x86)/MetaTrader 4"
exec /home/zab/Desktop/pocket/wine-wow64/bin/wine "/home/zab/.wine_mt4/drive_c/Program Files (x86)/MetaTrader 4/terminal.exe" "$@"
