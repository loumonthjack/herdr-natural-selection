#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -B checkout.py
bash render
clang++ -O3 -std=c++17 score.cpp -o score
./score > audio.f32
bash mux.sh
