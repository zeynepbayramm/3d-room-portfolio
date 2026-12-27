# Downloads CC0 assets from Poly Haven (https://polyhaven.com, CC0 license) into ./assets-src
# Textures -> assets-src/textures/<id>/<map>.jpg   Models -> assets-src/models/<id>/<id>.gltf (+bin, textures)
param(
  [string[]]$Textures = @(),
  [string[]]$Models = @(),
  [string]$Res = "1k"
)
$ErrorActionPreference = "Stop"
# Allow comma-separated values when invoked via `powershell -File`
$Textures = @($Textures | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$Models = @($Models | ForEach-Object { $_ -split "," } | Where-Object { $_ })
$root = Join-Path $PSScriptRoot "..\assets-src"

foreach ($id in $Textures) {
  $files = Invoke-RestMethod "https://api.polyhaven.com/files/$id"
  $dir = Join-Path $root "textures\$id"
  New-Item -ItemType Directory -Force $dir | Out-Null
  foreach ($map in @("Diffuse", "nor_gl", "Rough", "AO", "arm")) {
    $entry = $files.$map
    if ($null -eq $entry) { continue }
    $url = $entry.$Res.jpg.url
    if ($null -eq $url) { continue }
    $out = Join-Path $dir "$map.jpg"
    if (-not (Test-Path $out)) { Invoke-WebRequest $url -OutFile $out }
    Write-Output "texture $id/$map"
  }
}

foreach ($id in $Models) {
  $files = Invoke-RestMethod "https://api.polyhaven.com/files/$id"
  $g = $files.gltf.$Res.gltf
  if ($null -eq $g) { Write-Output "no gltf for $id"; continue }
  $dir = Join-Path $root "models\$id"
  New-Item -ItemType Directory -Force $dir | Out-Null
  Invoke-WebRequest $g.url -OutFile (Join-Path $dir "$id.gltf")
  foreach ($p in $g.include.PSObject.Properties) {
    $out = Join-Path $dir $p.Name
    New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null
    Invoke-WebRequest $p.Value.url -OutFile $out
  }
  Write-Output "model $id"
}
