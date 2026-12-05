#!/bin/sh
# Unduh image sandbox sekali di server. Runtime memakai --pull never, jadi image harus sudah ada.
set -eu
for img in python:3.12-alpine node:22-alpine alpine:3.20 ruby:3.3-alpine; do
  echo "pull $img"
  docker pull "$img"
done
