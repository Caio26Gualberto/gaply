@echo off

echo ==========================================
echo        GAPLY MIGRATOR
echo ==========================================
echo.

echo Applying EF Core migrations...
echo.

cd /d %~dp0

dotnet ef database update ^
  --project src\Gaply.Infra.Data ^
  --startup-project src\Gaply.Infra.Data

echo.
echo Done.
pause
