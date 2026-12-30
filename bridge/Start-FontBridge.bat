@echo off
title BibleShow 5 Verse Font Bridge (Port 8283)
echo Starting BibleShow 5 Verse Font Size Bridge on port 8283...
echo Keep this window open while controlling BibleShow verse font size from Bitfocus Companion.
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0BibleShow-FontBridge.ps1" -Port 8283
pause
