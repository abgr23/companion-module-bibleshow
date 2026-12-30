<#
.SYNOPSIS
    HTTP Bridge for BibleShow 5 live Scripture Verse Font Size (VerFntMaxSld)
    Listens on http://+:8283/ (or localhost fallback) so Bitfocus Companion on a NAS
    can adjust the REAL BibleShow 5 displayed verse font size (Options -> Configure -> Text -> Verse -> Maximum Size).

.NOTES
    Endpoints:
      GET /font                  -> {"ok":true,"size":76,"min":20,"max":200,"source":"uia"|"ini"}
      GET /font/increase?step=4  -> increments VerFntMaxSld by step
      GET /font/decrease?step=4  -> decrements VerFntMaxSld by step
      GET /font/set?size=84      -> sets VerFntMaxSld to exact size
      GET /ref-font/increase?step=4
      GET /ref-font/decrease?step=4
      GET /health                -> {"ok":true,"bibleshowRunning":true}
#>
param(
    [int]$Port = 8283,
    [string]$IniPath = "C:\BibleShow5\BibleShow.ini",
    [int]$MinSize = 10,
    [int]$MaxSize = 200
)

Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes

function Get-IniFontSize([string]$key) {
    if (-not (Test-Path $IniPath)) { return $null }
    $line = Select-String -Path $IniPath -Pattern "^$key=(\d+(?:\.\d+)?)" | Select-Object -First 1
    if ($line) { return [int][Math]::Round([double]$line.Matches[0].Groups[1].Value) }
    return $null
}

function Select-TabByAid($root, [string]$aid) {
    $cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, $aid)
    $tab = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $cond)
    if ($tab) {
        $sp = $null
        if ($tab.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$sp)) {
            if (-not $sp.Current.IsSelected) {
                $sp.Select()
                Start-Sleep -Milliseconds 120
            }
            return $true
        }
    }
    return $false
}

function Find-FontSlider([string]$target = "verse") {
    $proc = Get-Process BibleShow -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $proc -or $proc.MainWindowHandle -eq 0) {
        return @{ error = "BibleShow is not running" }
    }
    $root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
    $sliderAid = if ($target -eq "ref") { "TxtRefFntMaxSld" } else { "TxtVerFntMaxSld" }
    $subTabAid = if ($target -eq "ref") { "TxtRefTab" } else { "TxtVerTab" }

    $sCond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, $sliderAid)
    $slider = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $sCond)

    if (-not $slider) {
        # Navigate Options -> Configure -> Text -> Verse/Reference
        $null = Select-TabByAid $root "CfgTab"
        $null = Select-TabByAid $root "TxtTab"
        $null = Select-TabByAid $root $subTabAid
        Start-Sleep -Milliseconds 150
        $slider = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $sCond)
    }

    if (-not $slider) {
        return @{ error = "Slider $sliderAid not exposed. Open Options -> Configure -> Text -> $(if ($target -eq 'ref') {'Reference'} else {'Verse'}) in BibleShow 5." }
    }

    $rv = $null
    if (-not $slider.TryGetCurrentPattern([System.Windows.Automation.RangeValuePattern]::Pattern, [ref]$rv)) {
        return @{ error = "Slider $sliderAid does not support RangeValuePattern" }
    }
    return @{ slider = $slider; pattern = $rv }
}

function Handle-FontRequest([string]$path, $query) {
    $target = if ($path.StartsWith("/ref-font")) { "ref" } else { "verse" }
    $iniKey = if ($target -eq "ref") { "RefFntMaxSize" } else { "VerFntMaxSize" }

    if ($path -eq "/health") {
        $running = [bool](Get-Process BibleShow -ErrorAction SilentlyContinue)
        return @{ ok = $true; bibleshowRunning = $running; port = $Port }
    }

    $res = Find-FontSlider $target
    if ($path -eq "/font" -or $path -eq "/ref-font") {
        if ($res.pattern) {
            return @{
                ok = $true
                target = $target
                size = [int][Math]::Round($res.pattern.Current.Value)
                min = [int][Math]::Round($res.pattern.Current.Minimum)
                max = [int][Math]::Round($res.pattern.Current.Maximum)
                source = "uia"
            }
        }
        $iniVal = Get-IniFontSize $iniKey
        if ($null -ne $iniVal) {
            return @{
                ok = $true
                target = $target
                size = $iniVal
                min = $MinSize
                max = $MaxSize
                source = "ini"
                warning = $res.error
            }
        }
        return @{ ok = $false; target = $target; error = $res.error }
    }

    if (-not $res.pattern) {
        return @{ ok = $false; target = $target; error = $res.error }
    }

    $rv = $res.pattern
    $cur = [double]$rv.Current.Value
    $min = [double]$rv.Current.Minimum
    $max = [double]$rv.Current.Maximum
    if ($max -le $min) { $min = $MinSize; $max = $MaxSize }

    $step = 4
    if ($query["step"]) {
        $parsed = 0
        if ([int]::TryParse($query["step"], [ref]$parsed) -and $parsed -gt 0) { $step = $parsed }
    }

    $newVal = $cur
    if ($path -match "/increase$") {
        $newVal = [Math]::Min($max, $cur + $step)
    } elseif ($path -match "/decrease$") {
        $newVal = [Math]::Max($min, $cur - $step)
    } elseif ($path -match "/set$") {
        $reqSize = 0
        if ([double]::TryParse($query["size"], [ref]$reqSize)) {
            $newVal = [Math]::Max($min, [Math]::Min($max, $reqSize))
        } else {
            return @{ ok = $false; error = "Missing or invalid ?size= parameter" }
        }
    } else {
        return @{ ok = $false; error = "Unknown endpoint: $path" }
    }

    $rv.SetValue($newVal)
    return @{
        ok = $true
        target = $target
        previousSize = [int][Math]::Round($cur)
        size = [int][Math]::Round($rv.Current.Value)
        min = [int][Math]::Round($min)
        max = [int][Math]::Round($max)
        source = "uia"
    }
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://+:$Port/"
$listener.Prefixes.Add($prefix)
try {
    $listener.Start()
    Write-Host "[BibleShow Font Bridge] Listening on http://0.0.0.0:$Port/ (Ctrl+C to stop)" -ForegroundColor Green
} catch {
    $listener = New-Object System.Net.HttpListener
    $prefix = "http://127.0.0.1:$Port/"
    $listener.Prefixes.Add($prefix)
    $listener.Start()
    Write-Host "[BibleShow Font Bridge] Listening on $prefix (run as Admin or add urlacl for LAN access)" -ForegroundColor Yellow
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $resp = $ctx.Response
        try {
            $p = $req.Url.AbsolutePath.TrimEnd("/").ToLowerInvariant()
            if (-not $p) { $p = "/font" }
            $result = Handle-FontRequest $p $req.QueryString
            $status = if ($result.ok) { 200 } else { 409 }
            $json = $result | ConvertTo-Json -Compress
        } catch {
            $status = 500
            $json = (@{ ok = $false; error = $_.Exception.Message }) | ConvertTo-Json -Compress
        }
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
        $resp.StatusCode = $status
        $resp.ContentType = "application/json; charset=utf-8"
        $resp.ContentLength64 = $bytes.Length
        $resp.OutputStream.Write($bytes, 0, $bytes.Length)
        $resp.OutputStream.Close()
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
