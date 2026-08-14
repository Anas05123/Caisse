Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'tsx watch' } | ForEach-Object {
  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  Write-Output ("killed " + $_.ProcessId)
}
Start-Sleep -Seconds 2
$env:PORT = "4000"
$p = Start-Process -FilePath "npm.cmd" -ArgumentList "run","dev:api" -WorkingDirectory "C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse" -RedirectStandardOutput ".freebuff\api3.log" -RedirectStandardError ".freebuff\api3.log.err" -WindowStyle Hidden -PassThru
Write-Output ("started " + $p.Id)
