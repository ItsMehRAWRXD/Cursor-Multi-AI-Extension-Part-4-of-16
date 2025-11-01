# Batch Payload Processor
# Process multiple files with different algorithms and output formats

param(
    [string]$InputDirectory = ".",
    [string]$OutputDirectory = "output",
    [ValidateSet('camellia','aes','chacha','all')][string]$Algorithm = 'aes',
    [ValidateSet('c','cpp','asm','java','all')][string]$Language = 'c'
)

# Create output directory
if (-not (Test-Path $OutputDirectory)) {
    New-Item -ItemType Directory -Path $OutputDirectory | Out-Null
}

# Get all binary files
$extensions = @('*.dll', '*.exe', '*.bin', '*.ps1', '*.py', '*.docx', '*.pdf')
$files = Get-ChildItem -Path $InputDirectory -Include $extensions -Recurse

$algorithms = if($Algorithm -eq 'all') { @('camellia','aes','chacha') } else { @($Algorithm) }
$languages = if($Language -eq 'all') { @('c','cpp','asm','java') } else { @($Language) }

foreach($file in $files) {
    foreach($alg in $algorithms) {
        foreach($lang in $languages) {
            $outputName = "$($file.BaseName)_$($alg)_$($lang)"
            $outputExt = switch($lang) {
                'c' { '.c' }
                'cpp' { '.cpp' }
                'asm' { '.asm' }
                'java' { '.java' }
            }
            
            $outputPath = Join-Path $OutputDirectory "$outputName$outputExt"
            
            Write-Host "Processing: $($file.Name) -> $outputName$outputExt" -ForegroundColor Green
            
            try {
                & ".\Encrypt-PolymorphicLoader.ps1" -InputFile $file.FullName -Algorithm $alg -Language $lang -OutputFile $outputPath
            }
            catch {
                Write-Host "Error processing $($file.Name): $($_.Exception.Message)" -ForegroundColor Red
            }
        }
    }
}

Write-Host "Batch processing complete. Output in: $OutputDirectory" -ForegroundColor Cyan