@echo off
title BibleShow 5 Verse Font Bridge (Calibrate Slider)
echo One-time calibration for BibleShow 5 'Maximum Size' slider.
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0BibleShow-FontBridge.ps1" -Calibrate
pause
