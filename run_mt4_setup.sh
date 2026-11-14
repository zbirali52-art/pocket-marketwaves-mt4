#!/bin/bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "=========================================================="
echo "      MetaTrader 4 Desktop Setup & Indicator Installer    "
echo "=========================================================="

echo "[1/4] Installing Wine compatibility layer (requires sudo password)..."
sudo dnf install wine wine-mono -y

echo "[2/4] Launching MetaTrader 4 Setup Wizard..."
echo "Please click 'Next' and complete the on-screen installer."
wine "$DIR/mt4setup.exe"

echo "[3/4] Locating MT4 installation directory in Wine..."
MT4_DIR=$(find "$HOME/.wine/drive_c/Program Files (x86)" "$HOME/.wine/drive_c/Program Files" -maxdepth 2 -type d -name "MQL4" 2>/dev/null | head -n 1 || true)

if [ -n "$MT4_DIR" ]; then
    PARENT_DIR="$(dirname "$MT4_DIR")"
    echo "Found MT4 folder: $PARENT_DIR"
    mkdir -p "$MT4_DIR/Indicators"
    mkdir -p "$PARENT_DIR/templates"
    
    cp -v "$DIR/MarketWaves_Fractals.mq4" "$MT4_DIR/Indicators/"
    cp -v "$DIR/MarketWaves.tpl" "$PARENT_DIR/templates/"
    cp -v "$DIR/MarketWaves.tpl" "$PARENT_DIR/templates/default.tpl"
    echo "[+] Custom Indicator & TradingView Template installed successfully!"
else
    echo "Note: If MQL4 folder was not created yet, launch MT4 once, click 'File -> Open Data Folder', and copy MarketWaves_Fractals.mq4 into MQL4/Indicators."
fi

echo "=========================================================="
echo "Setup Complete! You can now log into PoTrade-Server."
echo "=========================================================="
