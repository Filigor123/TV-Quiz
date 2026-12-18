param([string]$Voice='Microsoft Pavel', [string]$Ffmpeg, [string[]]$Only)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$voiceFolder=Join-Path $PSScriptRoot '../episodes/remember-case-01/voice'
$lines=Get-Content -Raw -Encoding utf8 (Join-Path $voiceFolder 'script.json') | ConvertFrom-Json
$speaker=[System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
    $speaker.SelectVoice($Voice)
    $speaker.Rate=-1
    $speaker.Volume=90
    foreach($line in $lines.PSObject.Properties){
        if($Only -and $line.Name -notin $Only){continue}
        $wave=Join-Path $voiceFolder ($line.Name+'.wav')
        $target=Join-Path $voiceFolder ($line.Name+'.mp3')
        $speaker.SetOutputToWaveFile($wave)
        $speaker.Speak([string]$line.Value)
        $speaker.SetOutputToNull()
        & $Ffmpeg -hide_banner -loglevel error -y -i $wave -af 'silenceremove=start_periods=1:start_duration=0.05:start_threshold=-48dB,apad=pad_dur=0.08,loudnorm=I=-20:LRA=7:TP=-2' -ac 1 -ar 24000 -b:a 64k $target
        if($LASTEXITCODE -ne 0){throw "Не удалось сохранить $target"}
        Remove-Item -LiteralPath $wave
    }
} finally { $speaker.Dispose() }
