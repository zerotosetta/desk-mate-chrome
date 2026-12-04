param(
  [Parameter(Mandatory=$true)][string]$BuildDirectory,
  [Parameter(Mandatory=$true)][string]$ZipPath
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$buildPath = (Resolve-Path -LiteralPath $BuildDirectory).Path
[System.IO.Compression.ZipFile]::CreateFromDirectory($buildPath, $ZipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)
$archive = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
try {
  if ($null -eq $archive.GetEntry('manifest.json')) { throw 'ZIP must contain manifest.json at its root.' }
  $expected = @(Get-ChildItem -LiteralPath $buildPath -Recurse -File)
  $entries = @($archive.Entries | Where-Object { $_.Name -ne '' })
  if ($entries.Count -ne $expected.Count) { throw 'ZIP file count does not match the build.' }
  foreach ($entry in $entries) {
    $relative = $entry.FullName.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
    $source = Join-Path $buildPath $relative
    $stream = $entry.Open()
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { $actual = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '') }
    finally { $stream.Dispose(); $sha.Dispose() }
    $sourceStream = [System.IO.File]::OpenRead($source)
    $sourceSha = [System.Security.Cryptography.SHA256]::Create()
    try { $expectedHash = [BitConverter]::ToString($sourceSha.ComputeHash($sourceStream)).Replace('-', '') }
    finally { $sourceStream.Dispose(); $sourceSha.Dispose() }
    if ($actual -ne $expectedHash) { throw "ZIP content mismatch: $relative" }
  }
  Write-Output "Verified every ZIP entry against the build ($($entries.Count) files)."
} finally { $archive.Dispose() }
