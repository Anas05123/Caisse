# Windows Defender Firewall Rule Enforcer for ERP Server
# Run as Administrator in PowerShell

Write-Host "Configuring Windows Firewall rules for ERP Server Security..." -ForegroundColor Cyan

# 1. Block PostgreSQL Port 5432 from all external/remote networks (Allow Localhost Only)
Remove-NetFirewallRule -DisplayName "Block Postgres 5432 External" -ErrorAction SilentlyContinue
New-NetFirewallRule -DisplayName "Block Postgres 5432 External" `
    -Direction Inbound `
    -LocalPort 5432 `
    -Protocol TCP `
    -Action Block `
    -RemoteAddress Any `
    -Description "PostgreSQL must never be exposed on LAN or WAN. Only local services may access."

# 2. Block direct HTTP Port 4000 from external access (Force HTTPS through Reverse Proxy)
Remove-NetFirewallRule -DisplayName "Block Raw HTTP 4000" -ErrorAction SilentlyContinue
New-NetFirewallRule -DisplayName "Block Raw HTTP 4000" `
    -Direction Inbound `
    -LocalPort 4000 `
    -Protocol TCP `
    -Action Block `
    -RemoteAddress Any `
    -Description "Direct unencrypted Node.js port 4000 blocked. Client PCs must connect via HTTPS (Port 443)."

# 3. Allow HTTPS Port 443 from LAN and VPN subnets
Remove-NetFirewallRule -DisplayName "Allow ERP HTTPS 443" -ErrorAction SilentlyContinue
New-NetFirewallRule -DisplayName "Allow ERP HTTPS 443" `
    -Direction Inbound `
    -LocalPort 443 `
    -Protocol TCP `
    -Action Allow `
    -RemoteAddress "192.168.0.0/16", "10.0.0.0/8", "172.16.0.0/12", "127.0.0.1" `
    -Description "Allow encrypted HTTPS traffic from LAN and WireGuard VPN clients."

# 4. Allow WireGuard VPN Port 51820 UDP for Remote External PCs
Remove-NetFirewallRule -DisplayName "Allow WireGuard VPN 51820 UDP" -ErrorAction SilentlyContinue
New-NetFirewallRule -DisplayName "Allow WireGuard VPN 51820 UDP" `
    -Direction Inbound `
    -LocalPort 51820 `
    -Protocol UDP `
    -Action Allow `
    -Description "Allow encrypted WireGuard VPN tunnel from external client PCs."

Write-Host "Firewall rules applied successfully! Only HTTPS (443) and WireGuard (51820 UDP) are accessible." -ForegroundColor Green
