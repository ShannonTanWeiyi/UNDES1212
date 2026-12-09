#!/bin/zsh
set -e
exhibit_dir="$(cd "$(dirname "$0")" && pwd)"
open "$exhibit_dir/index.html"
