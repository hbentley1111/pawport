# Windows PowerShell 5.1. Offline fictional sample only, never a quarantine reader.
param([Parameter(Mandatory=$true)][string]$Path,[ValidateSet("Png","Jpeg")][string]$Format="Png")
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime]
$null=[Windows.Data.Pdf.PdfPageRenderOptions,Windows.Data.Pdf,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$methods=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$op=$methods | Where-Object { $_.IsGenericMethod -and $_.GetGenericArguments().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation' + [char]96 + '1' } | Select-Object -First 1
$action=$methods | Where-Object { !$_.IsGenericMethod -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' } | Select-Object -First 1
function Wait-FixtureOperation($Operation,[Type]$ResultType){
 if($ResultType){$task=$op.MakeGenericMethod($ResultType).Invoke($null,@($Operation))}
 else{$task=$action.Invoke($null,@($Operation))}
 if(!$task.Wait(12000)){$Operation.Cancel();throw 'OCR timeout'}
 if($ResultType){return $task.GetAwaiter().GetResult()}
}
function Read-FixtureImage($Stream,$Engine,$Number){
 $Stream.Seek(0)
 $decoder=Wait-FixtureOperation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($Stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
 if([long]$decoder.PixelWidth*$decoder.PixelHeight -gt 12000000){throw 'Image too large'}
 $bitmap=Wait-FixtureOperation ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
 try {
  $result=Wait-FixtureOperation ($Engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  # OCR engines can return table columns in reading order. Preserve the raw words
  # and assemble rows from bounding boxes for this upright fictional form.
  $words=@(foreach($line in $result.Lines){
   foreach($word in $line.Words){
    $b=$word.BoundingRect
    [PSCustomObject]@{text=$word.Text;x=$b.X;y=$b.Y;width=$b.Width;height=$b.Height;center=$b.Y+$b.Height/2}
   }
  })
  $rows=[Collections.Generic.List[string]]::new()
  $group=@()
  foreach($word in ($words | Sort-Object center)){
   if($group.Count -and ($word.center-$group[0].center) -gt [Math]::Max(8,$group[0].height*0.68)){
    $rows.Add((($group | Sort-Object x | ForEach-Object {$_.text}) -join ' '))
    $group=@()
   }
   $group+=$word
  }
  if($group.Count){$rows.Add((($group | Sort-Object x | ForEach-Object {$_.text}) -join ' '))}
  $lines=$rows.ToArray()
  $text=$lines -join [Environment]::NewLine
  if($text.Length -gt 30000){throw 'Page too long'}
  [PSCustomObject]@{number=$Number;text=$text;rawText=$result.Text;words=$words;angle=$result.TextAngle;warning=if($text.Trim().Length -lt 40){'Low text yield'}else{'Verify recognized text against source'}}
 } finally {$bitmap.Dispose()}
}
$file=Get-Item -LiteralPath $Path
if($file.Length -ne 27543){throw 'Unknown sample size'}
$bytes=[IO.File]::ReadAllBytes($file.FullName)
$sha=[Security.Cryptography.SHA256]::Create()
try{$id=[BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-','').ToLowerInvariant()}finally{$sha.Dispose()}
if($id -ne 'b08668a3613af1be3c8b9f8fdc4d6334672bfd30ec2c6d205526f5a172814110'){throw 'Unknown sample digest'}
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if(!$engine){throw 'English OCR unavailable'}
$memory=[IO.MemoryStream]::new($bytes,$false)
$stream=[System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memory)
try {
 $pdf=Wait-FixtureOperation ([Windows.Data.Pdf.PdfDocument]::LoadFromStreamAsync($stream)) ([Windows.Data.Pdf.PdfDocument])
 if($pdf.PageCount -lt 1 -or $pdf.PageCount -gt 20){throw 'Page limit'}
 $pages=@(for($i=0;$i -lt $pdf.PageCount;$i++){
   $page=$pdf.GetPage($i)
   $image=[Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
   try{
     $options=[Windows.Data.Pdf.PdfPageRenderOptions]::new()
     $options.DestinationWidth=1800
     $null=[Windows.Graphics.Imaging.BitmapEncoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
     $options.BitmapEncoderId=if($Format -eq "Png"){[Windows.Graphics.Imaging.BitmapEncoder]::PngEncoderId}else{[Windows.Graphics.Imaging.BitmapEncoder]::JpegEncoderId}
     Wait-FixtureOperation ($page.RenderToStreamAsync($image,$options)) $null
     Read-FixtureImage $image $engine ($i+1)
   } finally {$page.Dispose();$image.Dispose()}
 })
 if($pages.Count -ne 1 -or $pages[0].text -notmatch '(?m)^Rabies 2026-12-16 2027-12-16\r?$' -or
    $pages[0].text -notmatch '(?m)^FVRCP 2026-12-16 2027-12-16\r?$' -or
    $pages[0].text -notmatch '(?m)^Patient: Luna\r?$'){throw 'Fixture recognition mismatch'}
 [PSCustomObject]@{sourceId=$id;engine='Windows.Media.Ocr';format=$Format;pages=$pages} | ConvertTo-Json -Depth 6
} finally {$stream.Dispose();$memory.Dispose()}
