
Set-Location $PSScriptRoot

$env:MONGODB_URI="mongodb://127.0.0.1:27017/campus_placement"

$env:SPRING_DATA_MONGODB_URI=$env:MONGODB_URI

if (-not $env:JWT_SECRET) {
    $env:JWT_SECRET=[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
}

$env:ADMIN_EMAIL="guddu09@gmail.com"

$env:ADMIN_PASSWORD=Read-Host "12345678"

$env:DEMO_ENABLED="false"

$env:PORT="3000"

java -jar target/placement-1.0.0.jar