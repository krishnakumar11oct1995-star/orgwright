# Set console UTF-8 output encoding for emojis and clean formatting
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "OrgWright Studio — Network & Sharing Hub"

$rootDir = "C:\Users\Krishna\Downloads\Playwright"
$tokenFile = Join-Path $rootDir ".orgwright\lan-token"
$tunnelLog = Join-Path $rootDir ".orgwright\tunnel.log"
$cloudflaredBin = "C:\Program Files (x86)\cloudflared\cloudflared.exe"

# Ensure PATH includes npm, node, and pnpm
$extraPaths = @("C:\Users\Krishna\AppData\Roaming\npm", "C:\Program Files\nodejs", "C:\Program Files (x86)\cloudflared")
foreach ($p in $extraPaths) {
    if (Test-Path $p) {
        if ($env:PATH -notlike "*$p*") { $env:PATH = "$p;$env:PATH" }
    }
}

function Stop-StudioServices {
    Write-Host " [!] Stopping OrgWright Studio and Cloudflare Tunnel..." -ForegroundColor Yellow
    Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    $ports = 3001, 5173
    $conns = Get-NetTCPConnection -LocalPort $ports -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path $tunnelLog) {
        Remove-Item $tunnelLog -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 1
}

function Start-StudioServices {
    param([switch]$ForceRestart)

    if ($ForceRestart) {
        Stop-StudioServices
    }

    # 1. Read or generate LAN access token
    if (-not (Test-Path $tokenFile)) {
        New-Item -ItemType Directory -Path (Split-Path $tokenFile) -Force | Out-Null
        $fresh = [System.Guid]::NewGuid().ToString("N") + [System.Guid]::NewGuid().ToString("N").Substring(0, 16)
        Set-Content -Path $tokenFile -Value $fresh -NoNewline
    }
    $script:token = (Get-Content $tokenFile -Raw).Trim()

    # 2. Get active physical IPv4 address (prioritize Wi-Fi / Default Gateway interface, skip WSL / Hyper-V)
    $script:localIp = ""
    $defaultRoute = Get-NetRoute -DestinationPrefix "0.0.0.0/0" -ErrorAction SilentlyContinue | Sort-Object RouteMetric | Select-Object -First 1
    if ($defaultRoute) {
        $script:localIp = (Get-NetIPAddress -InterfaceIndex $defaultRoute.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue).IPAddress
    }
    if (-not $script:localIp) {
        $script:localIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {
            $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and
            $_.InterfaceAlias -notlike "*vEthernet*" -and $_.InterfaceAlias -notlike "*WSL*" -and
            $_.InterfaceAlias -notlike "*Virtual*" -and $_.InterfaceAlias -notlike "*VMware*"
        } | Select-Object -ExpandProperty IPAddress -First 1)
    }
    if (-not $script:localIp) { $script:localIp = "192.168.1.5" }

    Write-Host ""
    Write-Host "================================================================================" -ForegroundColor Cyan
    Write-Host "                  OrgWright Studio — Quality & Automation Hub                   " -ForegroundColor Cyan
    Write-Host "================================================================================" -ForegroundColor Cyan
    Write-Host ""

    # 3. Check / Start OrgWright Studio
    $studioListening = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
    if (-not $studioListening) {
        Write-Host " [1/2] Starting OrgWright Studio in LAN mode..." -ForegroundColor Yellow
        Start-Process -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$rootDir`" && pnpm run studio:lan" -WindowStyle Hidden
        
        $waited = 0
        while ($waited -lt 30) {
            Start-Sleep -Seconds 1
            $check = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
            if ($check) { break }
            $waited++
            Write-Host -NoNewline "."
        }
        Write-Host " [Ready]" -ForegroundColor Green
    } else {
        Write-Host " [1/2] OrgWright Studio is already running." -ForegroundColor Green
    }

    # 4. Check / Start Cloudflare Tunnel
    $cfProc = Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue
    $script:tunnelUrl = ""

    if ($cfProc -and (Test-Path $tunnelLog)) {
        $logContent = Get-Content $tunnelLog -Raw -ErrorAction SilentlyContinue
        # If log contains authorization error or expired tunnel, kill and restart
        if ($logContent -match 'Unauthorized: Tunnel not found' -or $logContent -match 'failed to request quick Tunnel' -or $logContent -match 'Retrying connection in') {
            Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
            $cfProc = $null
        } else {
            $allMatches = [regex]::Matches($logContent, 'https://[a-zA-Z0-9-]+\.trycloudflare\.com')
            if ($allMatches.Count -gt 0) {
                $script:tunnelUrl = $allMatches[$allMatches.Count - 1].Value
            }
        }
    }

    if (-not $script:tunnelUrl) {
        Write-Host " [2/2] Connecting Cloudflare secure public tunnel..." -ForegroundColor Yellow
        Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
        if (Test-Path $tunnelLog) { Remove-Item $tunnelLog -Force -ErrorAction SilentlyContinue }

        if (Test-Path $cloudflaredBin) {
            Start-Process -FilePath $cloudflaredBin -ArgumentList "tunnel --url http://localhost:5173 --logfile `"$tunnelLog`" --no-autoupdate" -WindowStyle Hidden
            $waited = 0
            while ($waited -lt 25) {
                Start-Sleep -Seconds 1
                if (Test-Path $tunnelLog) {
                    $logContent = Get-Content $tunnelLog -Raw -ErrorAction SilentlyContinue
                    $allMatches = [regex]::Matches($logContent, 'https://[a-zA-Z0-9-]+\.trycloudflare\.com')
                    if ($allMatches.Count -gt 0) {
                        $script:tunnelUrl = $allMatches[$allMatches.Count - 1].Value
                        break
                    }
                }
                $waited++
                Write-Host -NoNewline "."
            }
        }
        if ($script:tunnelUrl) {
            Write-Host " [Connected]" -ForegroundColor Green
        } else {
            Write-Host " [Tunnel initializing in background...]" -ForegroundColor DarkYellow
        }
    } else {
        Write-Host " [2/2] Cloudflare secure public tunnel is active." -ForegroundColor Green
    }

    $script:publicLink = if ($script:tunnelUrl) { "$($script:tunnelUrl)/?token=$($script:token)" } else { "Generating public link..." }
    $script:lanLink = "http://$($script:localIp):5173/?token=$($script:token)"
    $script:localLink = "http://localhost:5173/"

    Clear-Host
    Write-Host "================================================================================" -ForegroundColor Cyan
    Write-Host "                    OrgWright Studio — Quality Platform                         " -ForegroundColor Cyan
    Write-Host "================================================================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "🌐 1. Public URL for Different Networks (Anywhere in the World)" -ForegroundColor White
    Write-Host ""
    Write-Host "Share this HTTPS link with teammates working from home, mobile data, or other Wi-Fi networks:" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  $($script:publicLink)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "--------------------------------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "📶 2. Local Wi-Fi / Same Network URL" -ForegroundColor White
    Write-Host ""
    Write-Host "For other laptops connected to the same Wi-Fi network as your laptop:" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  $($script:lanLink)" -ForegroundColor Green
    Write-Host ""
    Write-Host "(Your laptop's current local Wi-Fi IP is $($script:localIp))" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "--------------------------------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "💻 3. Local Machine URL (Your Laptop)" -ForegroundColor White
    Write-Host ""
    Write-Host "  $($script:localLink)" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "--------------------------------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "🔑 Access Token" -ForegroundColor White
    Write-Host ""
    Write-Host "If anyone opens the links without the query string, they can click the `"LAN Key`" button in the top header and enter:" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  $($script:token)" -ForegroundColor Magenta
    Write-Host ""
    Write-Host "================================================================================" -ForegroundColor Cyan
    Write-Host " [O] Open Studio | [C] Copy Public | [L] Copy Wi-Fi | [R] Restart | [X] Stop | [Q] Exit" -ForegroundColor Cyan
    Write-Host "================================================================================" -ForegroundColor Cyan
}

# Initial startup
Start-StudioServices

while ($true) {
    Write-Host ""
    $key = (Read-Host "Choose an option (O, C, L, R, X, Q)").Trim().ToUpper()
    if ($key -eq "O") {
        Start-Process $script:localLink
        Write-Host " [✓] Opened Studio in your browser." -ForegroundColor Green
    }
    elseif ($key -eq "C") {
        if ($script:tunnelUrl) {
            Set-Clipboard -Value $script:publicLink
            Write-Host " [✓] Public link copied to clipboard!" -ForegroundColor Green
        } else {
            Write-Host " [!] Tunnel URL not ready yet." -ForegroundColor Yellow
        }
    }
    elseif ($key -eq "L") {
        Set-Clipboard -Value $script:lanLink
        Write-Host " [✓] Local Wi-Fi link copied to clipboard!" -ForegroundColor Green
    }
    elseif ($key -eq "R") {
        Write-Host " [i] Restarting all OrgWright services..." -ForegroundColor Cyan
        Start-StudioServices -ForceRestart
    }
    elseif ($key -eq "X") {
        Stop-StudioServices
        Write-Host " [✓] All OrgWright services stopped." -ForegroundColor Red
        Start-Sleep -Seconds 2
        break
    }
    elseif ($key -eq "Q" -or $key -eq "") {
        Write-Host " [i] Studio is still running in the background. Goodbye!" -ForegroundColor Cyan
        Start-Sleep -Seconds 1
        break
    }
}
