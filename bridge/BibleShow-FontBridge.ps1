<#
.SYNOPSIS
    LAN HTTP Bridge for BibleShow 5 live Scripture Verse Font Size (no Admin/urlacl needed!)
    Listens on 0.0.0.0:8283 via TcpListener so Bitfocus Companion on a NAS can reach it immediately.

    Because BibleShow 5's WPF OptTabCtl does not expose TxtVerFntMaxSld to Windows UI Automation,
    this bridge supports BOTH:
      1. Live UIA RangeValuePattern (if exposed by BibleShow)
      2. One-time calibrated slider control (bridge\slider-config.json via Calibrate-Slider.bat)
         which clicks the exact tick on BibleShow's "Maximum Size:" slider and immediately restores
         your mouse cursor position!

.NOTES
    Endpoints:
      GET /health                -> {"ok":true,"bibleshowRunning":true,"mode":"calibrated"|"uia"|"uncalibrated","port":8283}
      GET /font                  -> {"ok":true,"size":76,"min":10,"max":150,"source":"calibrated"|"uia"|"ini"}
      GET /font/increase?step=4  -> increases BibleShow Verse Maximum Size by step
      GET /font/decrease?step=4  -> decreases BibleShow Verse Maximum Size by step
      GET /font/set?size=84      -> sets BibleShow Verse Maximum Size to exact value
      GET /ref-font/increase|decrease|set
#>
param(
    [int]$Port = 8283,
    [string]$IniPath = "C:\BibleShow5\BibleShow.ini",
    [string]$ConfigPath = "",
    [switch]$Calibrate
)

Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class BSWin32 {
    [StructLayout(LayoutKind.Sequential)]
    public struct POINT { public int X; public int Y; }

    [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT lpPoint);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, int dx, int dy, uint dwData, UIntPtr dwExtraInfo);

    public const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
    public const uint MOUSEEVENTF_LEFTUP   = 0x0004;

    public static void ClickAndRestore(IntPtr targetHwnd, int x, int y) {
        POINT oldPos;
        GetCursorPos(out oldPos);
        IntPtr oldFg = GetForegroundWindow();

        if (targetHwnd != IntPtr.Zero && oldFg != targetHwnd) {
            SetForegroundWindow(targetHwnd);
            System.Threading.Thread.Sleep(60);
        }

        SetCursorPos(x, y);
        System.Threading.Thread.Sleep(25);
        mouse_event(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, UIntPtr.Zero);
        System.Threading.Thread.Sleep(25);
        mouse_event(MOUSEEVENTF_LEFTUP, 0, 0, 0, UIntPtr.Zero);
        System.Threading.Thread.Sleep(25);

        SetCursorPos(oldPos.X, oldPos.Y);
        if (oldFg != IntPtr.Zero && oldFg != targetHwnd) {
            SetForegroundWindow(oldFg);
        }
    }
}
"@

if (-not $ConfigPath) {
    $ConfigPath = Join-Path $PSScriptRoot "slider-config.json"
}

function Get-IniFontSize([string]$key) {
    if (-not (Test-Path $IniPath)) { return $null }
    $line = Select-String -Path $IniPath -Pattern "^$key=(\d+(?:\.\d+)?)" | Select-Object -First 1
    if ($line) { return [int][Math]::Round([double]$line.Matches[0].Groups[1].Value) }
    return $null
}

function Load-SliderConfig {
    if (-not (Test-Path $ConfigPath)) { return $null }
    try {
        return (Get-Content -Path $ConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json)
    } catch {
        return $null
    }
}

function Save-SliderConfig($cfg) {
    $cfg | ConvertTo-Json -Depth 5 | Set-Content -Path $ConfigPath -Encoding UTF8
}

function Run-Calibration {
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host "  BibleShow 5 Verse 'Maximum Size' Slider Calibration" -ForegroundColor Cyan
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host "1. Open BibleShow 5 and go to:"
    Write-Host "   OPTIONS -> Configure -> Text -> Verse" -ForegroundColor Yellow
    Write-Host "   (Make sure the 'Maximum Size:' slider is visible!)"
    Write-Host ""

    $curIni = Get-IniFontSize "VerFntMaxSize"
    if ($null -eq $curIni) { $curIni = 76 }

    Read-Host "Hover mouse over the LEFT END (minimum) of the Maximum Size slider, then press ENTER"
    $pLeft = [System.Windows.Forms.Cursor]::Position
    Write-Host "  Saved LEFT = ($($pLeft.X), $($pLeft.Y))" -ForegroundColor Green

    Read-Host "Hover mouse over the RIGHT END (maximum) of the Maximum Size slider, then press ENTER"
    $pRight = [System.Windows.Forms.Cursor]::Position
    Write-Host "  Saved RIGHT = ($($pRight.X), $($pRight.Y))" -ForegroundColor Green

    $minStr = Read-Host "Enter slider minimum value (press ENTER for 10)"
    $maxStr = Read-Host "Enter slider maximum value (press ENTER for 150)"
    $curStr = Read-Host "Enter current slider value shown in BibleShow (press ENTER for $curIni)"

    $minVal = if ($minStr -match '^\d+$') { [int]$minStr } else { 10 }
    $maxVal = if ($maxStr -match '^\d+$') { [int]$maxStr } else { 150 }
    $curVal = if ($curStr -match '^\d+$') { [int]$curStr } else { [int]$curIni }

    $cfg = [ordered]@{
        leftX = $pLeft.X
        leftY = $pLeft.Y
        rightX = $pRight.X
        rightY = $pRight.Y
        min = $minVal
        max = $maxVal
        currentSize = $curVal
        updatedAt = (Get-Date).ToString("o")
    }
    Save-SliderConfig $cfg
    Write-Host ""
    Write-Host "Calibration saved to $ConfigPath !" -ForegroundColor Green
    Write-Host "NOTE: Keep OPTIONS -> Configure -> Text -> Verse visible in BibleShow 5 when using Verse A+/A-." -ForegroundColor Yellow
}

if ($Calibrate) {
    Run-Calibration
    exit 0
}

function Try-FindUiaSlider([string]$target = "verse") {
    $proc = Get-Process BibleShow -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $proc -or $proc.MainWindowHandle -eq 0) { return $null }
    try {
        $root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
        $sliderAid = if ($target -eq "ref") { "TxtRefFntMaxSld" } else { "TxtVerFntMaxSld" }
        $sCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, $sliderAid)
        $slider = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $sCond)
        if (-not $slider) { return $null }
        $rv = $null
        if (-not $slider.TryGetCurrentPattern([System.Windows.Automation.RangeValuePattern]::Pattern, [ref]$rv)) { return $null }
        return $rv
    } catch {
        return $null
    }
}

function Handle-FontRequest([string]$path, [hashtable]$query) {
    $target = if ($path.StartsWith("/ref-font")) { "ref" } else { "verse" }
    $iniKey = if ($target -eq "ref") { "RefFntMaxSize" } else { "VerFntMaxSize" }
    $cfg = Load-SliderConfig
    $uia = Try-FindUiaSlider $target

    if ($path -eq "/health") {
        $running = [bool](Get-Process BibleShow -ErrorAction SilentlyContinue)
        $mode = if ($uia) { "uia" } elseif ($cfg) { "calibrated" } else { "uncalibrated" }
        return @{ ok = $true; bibleshowRunning = $running; mode = $mode; port = $Port }
    }

    if ($path -eq "/font" -or $path -eq "/ref-font") {
        if ($uia) {
            return @{
                ok = $true; target = $target
                size = [int][Math]::Round($uia.Current.Value)
                min = [int][Math]::Round($uia.Current.Minimum)
                max = [int][Math]::Round($uia.Current.Maximum)
                source = "uia"
            }
        }
        if ($cfg -and $target -eq "verse") {
            return @{
                ok = $true; target = $target
                size = [int]$cfg.currentSize
                min = [int]$cfg.min
                max = [int]$cfg.max
                source = "calibrated"
            }
        }
        $iniVal = Get-IniFontSize $iniKey
        if ($null -ne $iniVal) {
            return @{
                ok = $true; target = $target
                size = $iniVal; min = 10; max = 150
                source = "ini"
                warning = "Run bridge\Calibrate-Slider.bat once to enable live Verse Maximum Size control."
            }
        }
        return @{ ok = $false; target = $target; error = "Run bridge\Calibrate-Slider.bat once." }
    }

    $step = 4
    if ($query.ContainsKey("step")) {
        $parsed = 0
        if ([int]::TryParse($query["step"], [ref]$parsed) -and $parsed -gt 0) { $step = $parsed }
    }

    # 1) Prefer UIA if BibleShow ever exposes TxtVerFntMaxSld
    if ($uia) {
        $cur = [double]$uia.Current.Value
        $min = [double]$uia.Current.Minimum
        $max = [double]$uia.Current.Maximum
        if ($max -le $min) { $min = 10; $max = 150 }
        $newVal = $cur
        if ($path -match "/increase$") { $newVal = [Math]::Min($max, $cur + $step) }
        elseif ($path -match "/decrease$") { $newVal = [Math]::Max($min, $cur - $step) }
        elseif ($path -match "/set$") {
            $reqSize = 0
            if ([double]::TryParse($query["size"], [ref]$reqSize)) { $newVal = [Math]::Max($min, [Math]::Min($max, $reqSize)) }
            else { return @{ ok = $false; error = "Missing or invalid ?size=" } }
        } else { return @{ ok = $false; error = "Unknown endpoint: $path" } }
        $uia.SetValue($newVal)
        return @{
            ok = $true; target = $target
            previousSize = [int][Math]::Round($cur)
            size = [int][Math]::Round($uia.Current.Value)
            min = [int][Math]::Round($min); max = [int][Math]::Round($max)
            source = "uia"
        }
    }

    # 2) Calibrated mouse-click slider control (works even when UIA hides OptTabCtl content!)
    if (-not $cfg) {
        return @{
            ok = $false; target = $target
            error = "BibleShow hides TxtVerFntMaxSld from UI Automation. Run bridge\Calibrate-Slider.bat once on the BibleShow PC."
        }
    }

    $proc = Get-Process BibleShow -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $proc -or $proc.MainWindowHandle -eq 0) {
        return @{ ok = $false; error = "BibleShow is not running" }
    }

    $min = [double]$cfg.min
    $max = [double]$cfg.max
    $cur = [double]$cfg.currentSize
    if ($max -le $min) { return @{ ok = $false; error = "Invalid slider min/max in slider-config.json" } }

    $newVal = $cur
    if ($path -match "/increase$") { $newVal = [Math]::Min($max, $cur + $step) }
    elseif ($path -match "/decrease$") { $newVal = [Math]::Max($min, $cur - $step) }
    elseif ($path -match "/set$") {
        $reqSize = 0
        if ([double]::TryParse($query["size"], [ref]$reqSize)) { $newVal = [Math]::Max($min, [Math]::Min($max, $reqSize)) }
        else { return @{ ok = $false; error = "Missing or invalid ?size=" } }
    } else { return @{ ok = $false; error = "Unknown endpoint: $path" } }

    $ratio = ($newVal - $min) / ($max - $min)
    $clickX = [int][Math]::Round([double]$cfg.leftX + $ratio * ([double]$cfg.rightX - [double]$cfg.leftX))
    $clickY = [int][Math]::Round([double]$cfg.leftY + $ratio * ([double]$cfg.rightY - [double]$cfg.leftY))

    [BSWin32]::ClickAndRestore($proc.MainWindowHandle, $clickX, $clickY)

    $cfg.currentSize = [int][Math]::Round($newVal)
    $cfg.updatedAt = (Get-Date).ToString("o")
    Save-SliderConfig $cfg

    return @{
        ok = $true; target = $target
        previousSize = [int][Math]::Round($cur)
        size = [int]$cfg.currentSize
        min = [int]$min; max = [int]$max
        clickX = $clickX; clickY = $clickY
        source = "calibrated"
    }
}

function Parse-QueryString([string]$qs) {
    $map = @{}
    if (-not $qs) { return $map }
    foreach ($pair in $qs.TrimStart('?').Split('&')) {
        if (-not $pair) { continue }
        $kv = $pair.Split('=', 2)
        $k = [Uri]::UnescapeDataString($kv[0]).ToLowerInvariant()
        $v = if ($kv.Length -gt 1) { [Uri]::UnescapeDataString($kv[1]) } else { "" }
        $map[$k] = $v
    }
    return $map
}

# Use TcpListener on 0.0.0.0 — NO Admin rights and NO netsh urlacl required!
$tcp = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $Port)
$tcp.Start()

$modeLabel = if (Test-Path $ConfigPath) { "CALIBRATED SLIDER ($ConfigPath)" } else { "NOT CALIBRATED YET -> run Calibrate-Slider.bat once!" }
Write-Host "[BibleShow Font Bridge] Listening on http://0.0.0.0:$Port/ (LAN ready, no Admin needed!)" -ForegroundColor Green
Write-Host "[BibleShow Font Bridge] Mode: $modeLabel" -ForegroundColor Cyan

try {
    while ($true) {
        $client = $tcp.AcceptTcpClient()
        try {
            $stream = $client.GetStream()
            $stream.ReadTimeout = 3000
            $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $reqLine = $reader.ReadLine()
            if (-not $reqLine) { $client.Close(); continue }

            # Drain headers
            while ($true) {
                $h = $reader.ReadLine()
                if ([string]::IsNullOrEmpty($h)) { break }
            }

            $parts = $reqLine.Split(' ')
            $rawTarget = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
            $qIdx = $rawTarget.IndexOf('?')
            $path = if ($qIdx -ge 0) { $rawTarget.Substring(0, $qIdx) } else { $rawTarget }
            $qs = if ($qIdx -ge 0) { $rawTarget.Substring($qIdx + 1) } else { "" }
            $path = $path.TrimEnd('/').ToLowerInvariant()
            if (-not $path) { $path = "/font" }
            $query = Parse-QueryString $qs

            try {
                $result = Handle-FontRequest $path $query
                $status = if ($result.ok) { 200 } else { 409 }
                $statusText = if ($result.ok) { "OK" } else { "Conflict" }
                $json = $result | ConvertTo-Json -Compress
            } catch {
                $status = 500
                $statusText = "Internal Server Error"
                $json = (@{ ok = $false; error = $_.Exception.Message }) | ConvertTo-Json -Compress
            }

            Write-Host "  $(Get-Date -Format 'HH:mm:ss') $path?$qs -> $status $json"
            $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($json)
            $hdr = "HTTP/1.1 $status $statusText`r`nContent-Type: application/json; charset=utf-8`r`nContent-Length: $($bodyBytes.Length)`r`nConnection: close`r`n`r`n"
            $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
            $stream.Write($hdrBytes, 0, $hdrBytes.Length)
            $stream.Write($bodyBytes, 0, $bodyBytes.Length)
            $stream.Flush()
        } catch {
            # Ignore client disconnects
        } finally {
            $client.Close()
        }
    }
} finally {
    $tcp.Stop()
}
