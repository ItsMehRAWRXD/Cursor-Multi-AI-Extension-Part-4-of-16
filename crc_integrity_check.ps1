# CRC Integrity Check and Recovery
# Handles workspace CRC mismatch and system integrity failures

param([switch]$Force, [switch]$Repair)

Write-Host "[CRC] Workspace Integrity Check" -ForegroundColor Yellow

# Calculate current workspace CRC
$files = Get-ChildItem -Recurse -File -Exclude "*.log","*.tmp","*.bak"
$crcData = @()

foreach ($file in $files) {
    try {
        $hash = Get-FileHash $file.FullName -Algorithm MD5
        $crcData += [PSCustomObject]@{
            Path = $file.FullName
            Hash = $hash.Hash
            Size = $file.Length
        }
    } catch {
        Write-Warning "Failed to hash: $($file.FullName)"
    }
}

# Generate workspace signature
$workspaceCRC = ($crcData | ConvertTo-Json | Get-FileHash -Algorithm SHA256).Hash.Substring(0,8)
Write-Host "[CRC] Current workspace signature: 0x$workspaceCRC" -ForegroundColor Green

# Check for known issues
$issues = @()
if (Test-Path ".snapshot") { $issues += "Snapshot directory detected" }
if (Test-Path "*.vsix") { $issues += "Extension packages present" }
if ((Get-Process -Name "cursor" -ErrorAction SilentlyContinue).Count -gt 1) { 
    $issues += "Multiple Cursor instances running" 
}

if ($issues.Count -gt 0) {
    Write-Host "[WARNING] Potential integrity issues:" -ForegroundColor Red
    $issues | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
}

if ($Repair) {
    Write-Host "[REPAIR] Initiating workspace repair..." -ForegroundColor Cyan
    
    # Clean temporary files
    Get-ChildItem -Recurse -Include "*.tmp","*.log","*.bak" | Remove-Item -Force -ErrorAction SilentlyContinue
    
    # Reset workspace state
    if (Test-Path "workspace.state") { Remove-Item "workspace.state" -Force }
    
    # Recalculate and save new CRC
    $workspaceCRC | Out-File "workspace.crc" -Encoding ASCII
    
    Write-Host "[REPAIR] Workspace repair complete" -ForegroundColor Green
}

Write-Host "[CRC] Integrity check complete" -ForegroundColor Green