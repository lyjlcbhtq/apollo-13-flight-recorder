$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$voiceDir = New-Item -ItemType Directory -Force .local/demo-audio
$scenes = Get-Content -Raw -Encoding utf8 scripts/demo-scenes.json | ConvertFrom-Json
Add-Type -AssemblyName System.Speech
$synth = [System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
    $synth.SelectVoice('Microsoft Zira Desktop')
    $synth.Rate = 1
    foreach ($scene in $scenes) {
        $path = Join-Path $voiceDir ($scene[0] + '.wav')
        $synth.SetOutputToWaveFile($path)
        $synth.Speak($scene[1])
        $synth.SetOutputToNull()
    }
} finally { $synth.Dispose() }

