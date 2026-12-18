param([switch]$Stop)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot\.."
$root=(Get-Location).Path
if ($Stop) {
 foreach($name in 'api','web'){
  $file="$name.pid"
  if(Test-Path $file){
   $saved=Get-Content $file | ConvertFrom-Json
   $proc=Get-Process -Id $saved.id -ErrorAction SilentlyContinue
   if($proc -and $proc.StartTime.ToFileTimeUtc().ToString() -eq $saved.time -and $proc.ProcessName -in 'python','node'){
    taskkill.exe /PID $proc.Id /T /F
   }
   Remove-Item -LiteralPath $file
  }
 }
 exit
}
function Test-CareerProcess($name, $expected) {
 $file = "$name.pid"
 if (!(Test-Path -LiteralPath $file)) { return $false }
 $saved = Get-Content -Raw -LiteralPath $file | ConvertFrom-Json
 $proc = Get-Process -Id $saved.id -ErrorAction SilentlyContinue
 return ($proc -and $proc.ProcessName -eq $expected -and $proc.StartTime.ToFileTimeUtc().ToString() -eq $saved.time)
}
$running = @{
 api = Test-CareerProcess api python
 web = Test-CareerProcess web node
}
$ports = @{api=8001;web=5174}
foreach ($name in 'api','web') {
 $port = $ports[$name]
 if ($running[$name]) {
  Write-Host "Reusing CareerLens $name on port $port."
  continue
 }
 $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$port)
 try { $listener.Start() }
 catch {
  Write-Host "Cannot start CareerLens $name on port $port. Check which app is using it with netstat -ano | findstr :$port"
  exit 1
 } finally { $listener.Stop() }
}
if(!(Test-Path frontend/node_modules/vite/bin/vite.js) -or !(Test-Path .venv/Scripts/python.exe)){throw 'Run setup.bat first'}
function Start-CareerService($name,$exe,$arguments,$folder){
 $proc=Start-Process -WindowStyle Hidden -FilePath $exe -ArgumentList $arguments -WorkingDirectory $folder -RedirectStandardError "$root\$name.log" -PassThru
 @{id=$proc.Id;time=$proc.StartTime.ToFileTimeUtc().ToString()} | ConvertTo-Json | Set-Content "$name.pid"
}
if (!$running.api) { Start-CareerService api "$root\.venv\Scripts\python.exe" '-m uvicorn backend.app.main:app --port 8001' $root }
if (!$running.web) { Start-CareerService web 'node.exe' 'node_modules/vite/bin/vite.js' "$root\frontend" }
foreach($i in 1..90){
 try{
  $schema = Invoke-RestMethod http://127.0.0.1:8001/openapi.json -TimeoutSec 2
  if ($schema.info.title -ne 'CareerLens AI') { throw 'Unexpected API' }
  Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5174 -TimeoutSec 2 | Out-Null
  Write-Host 'CareerLens AI ready at http://127.0.0.1:5174'
  if (!$env:CAREERLENS_HEADLESS) { Start-Process http://127.0.0.1:5174 }
  exit
 }catch{Start-Sleep 1}
}
throw 'Check api.log and web.log, then run stop.bat'
