# Builds index.html from src/ and shows it at http://localhost:8000, on Windows, with nothing to install.
#   powershell -ExecutionPolicy Bypass -File tools\laptop.ps1          build, then serve until you close it
#   powershell -ExecutionPolicy Bypass -File tools\laptop.ps1 -Build   only build
# Only this laptop can open the address. Nothing goes online.
param([switch]$Build, [int]$Port = 8000)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')); $src = Join-Path $root 'src'; $utf8 = New-Object Text.UTF8Encoding($false)

# the same pieces in the same order as src/build.py
function Build-Page {
  $list = [regex]::Match([IO.File]::ReadAllText("$src\build.py"), "for n in \[(.*?)\]").Groups[1].Value
  $page = -join ([regex]::Matches($list, "'([^']+)'") | ForEach-Object { [IO.File]::ReadAllText((Join-Path $src $_.Groups[1].Value), $utf8) })
  $font = [Convert]::ToBase64String([IO.File]::ReadAllBytes("$src\anybody.woff2"))
  [IO.File]::WriteAllText("$root\index.html", $page.Replace('__FONT__', $font), $utf8)
}
Build-Page; Write-Host 'built index.html'; if ($Build) { return }

$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.png' = 'image/png'; '.wav' = 'audio/wav'; '.json' = 'application/json' }
$web = New-Object Net.HttpListener; $web.Prefixes.Add("http://localhost:$Port/"); $web.Start(); Write-Host "open http://localhost:$Port in Chrome. Ctrl+C stops it."
try {
  while ($web.IsListening) {
    $c = $web.GetContext(); $r = $c.Response
    try {
      $name = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/'); if (!$name) { $name = 'index.html' }
      $file = [IO.Path]::GetFullPath((Join-Path $root $name)); $r.Headers['Cache-Control'] = 'no-store'
      if ($file.StartsWith($root.TrimEnd('\') + '\') -and $file -notmatch '\\\.git(\\|$)' -and (Test-Path -LiteralPath $file -PathType Leaf)) {
        $b = [IO.File]::ReadAllBytes($file); $t = $types[[IO.Path]::GetExtension($file)]; if ($t) { $r.ContentType = $t }; $r.ContentLength64 = $b.Length; $r.OutputStream.Write($b, 0, $b.Length)
      } else { $r.StatusCode = 404 }
    } catch { Write-Host "skipped one: $($_.Exception.Message)" } finally { try { $r.Close() } catch {} }
  }
} finally { $web.Close() }
