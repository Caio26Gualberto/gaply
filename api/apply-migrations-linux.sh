#!/bin/bash

echo "=========================================="
echo "        GAPLY MIGRATOR"
echo "=========================================="
echo

# Vai para a pasta onde está o script
cd "$(dirname "$0")"

dotnet ef database update \
  --project src/Gaply.Infra.Data \
  --startup-project src/Gaply.Infra.Data

echo
echo "Done."
