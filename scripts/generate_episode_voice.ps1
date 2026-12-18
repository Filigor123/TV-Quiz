param([string]$Voice='Microsoft Pavel', [string]$Ffmpeg, [string[]]$Only, [switch]$Editorial)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$voiceFolder=Join-Path $PSScriptRoot '../episodes/remember-case-01/voice'
$lines=Get-Content -Raw -Encoding utf8 (Join-Path $voiceFolder 'script.json') | ConvertFrom-Json
$entries=$lines.PSObject.Properties
if($Editorial){
    $voiceFolder=Join-Path $PSScriptRoot '../content/editorial/voice'
    $pack=Get-Content -Raw -Encoding utf8 (Join-Path $PSScriptRoot '../content/editorial/season-01.json') | ConvertFrom-Json
    $entries=foreach($episode in $pack.episodes){foreach($round in $episode.rounds){foreach($question in $round.questions){[PSCustomObject]@{Name=$question.id;Value=$question.text}}}}
    New-Item -ItemType Directory -Force -Path $voiceFolder | Out-Null
}
$speaker=[System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
    $speaker.SelectVoice($Voice)
    $speaker.Rate=-1
    $speaker.Volume=90
    foreach($line in $entries){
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
