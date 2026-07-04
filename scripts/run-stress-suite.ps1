Write-Host "Starting Next.js server..."
$serverProcess = Start-Process -FilePath "node" -ArgumentList "node_modules/next/dist/bin/next", "start" -PassThru -NoNewWindow

Write-Host "Waiting 10 seconds for server to boot..."
Start-Sleep -Seconds 10

Write-Host "Running Stress Test..."
node scripts/run-stress.js | Out-String | Write-Host

Write-Host "Stopping Next.js server..."
if ($serverProcess) {
    Stop-Process -Id $serverProcess.Id -Force
}
Write-Host "Test complete."
