# Prints the SHA-256 fingerprint of every signing certificate in an APK (v2, v3 and v3.1 signature
# blocks). keytool can't read these; Play signs apps for Android 7+ with them only.
# Usage (PowerShell): .\apk-certificates.ps1 "$HOME\Downloads\app.apk"
# Download the APK from Play Console: App bundle explorer -> the version -> Downloads ->
# "Signed, universal APK". The fingerprints it prints must all be in ANDROID_APP_SHA256.
param([Parameter(Mandatory = $true)][string]$Path)
$b = [IO.File]::ReadAllBytes((Resolve-Path $Path))
function U32($o) { [BitConverter]::ToUInt32($b, [int]$o) }
# End of central directory record, then the APK Signing Block just before the central directory.
$e = -1; for ($i = $b.Length - 22; $i -ge 0; $i--) { if ((U32 $i) -eq 101010256) { $e = $i; break } }
if ($e -lt 0) { throw "Not an APK (no end of central directory)." }
$cd = U32 ($e + 16)
$sz = [BitConverter]::ToUInt64($b, [int]($cd - 24))
$pos = [long]$cd - [long]$sz; $stop = [long]$cd - 24
$names = @{ '1896449818' = 'v2'; '4032000192' = 'v3'; '462663009' = 'v3.1' }
while ($pos -lt $stop) {
  $len = [BitConverter]::ToUInt64($b, [int]$pos); $id = U32 ($pos + 8)
  if ($names.ContainsKey("$id")) {
    $s = $pos + 12; $signersEnd = $s + 4 + (U32 $s); $p = $s + 4
    while ($p -lt $signersEnd) {
      $signerLen = U32 $p; $q = $p + 8
      $q = $q + 4 + (U32 $q)
      $certsEnd = $q + 4 + (U32 $q); $c = $q + 4
      while ($c -lt $certsEnd) {
        $cl = U32 $c; $cert = New-Object byte[] $cl; [Array]::Copy($b, $c + 4, $cert, 0, $cl)
        $h = [Security.Cryptography.SHA256]::Create().ComputeHash($cert)
        "{0}: {1}" -f $names["$id"], (($h | ForEach-Object { $_.ToString('X2') }) -join ':')
        $c = $c + 4 + $cl
      }
      $p = $p + 4 + $signerLen
    }
  }
  $pos = $pos + 8 + $len
}
