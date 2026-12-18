"""Encode original animated illustrations and licensed sound recordings for the episode."""
import argparse
import math
import re
import subprocess
import tempfile
import wave
from pathlib import Path
from PIL import Image, ImageOps
import numpy as np

ROOT = Path(__file__).resolve().parent.parent / 'episodes' / 'remember-case-01'
MEDIA = ROOT / 'media'
ART = ROOT / 'art'
WIDTH, HEIGHT, FPS = 960, 640, 30


def run(ffmpeg, *args, **kwargs):
    return subprocess.run([ffmpeg, '-hide_banner', '-y', *map(str, args)], check=True, **kwargs)


def picture(name):
    return ImageOps.fit(Image.open(ART / name).convert('RGB'), (WIDTH, HEIGHT), method=Image.Resampling.LANCZOS)


def attacks(ffmpeg, source, limit=6):
    result = run(ffmpeg, '-t', limit, '-i', source, '-af', 'silencedetect=noise=-35dB:d=0.07', '-f', 'null', '-', capture_output=True, text=True)
    return [float(t) for t in re.findall(r'silence_end: ([\d.]+)', result.stderr)]


def contact_frame(source, time, hits):
    # The two sides approach each other just before each actual recorded impact.
    motion = max([max(0, 1 - abs(time - hit) / 0.10) for hit in hits] or [0])
    shift = round(9 * motion)
    if not shift:
        return source
    # Both shifted halves extend past the crop, avoiding empty bands at the edge.
    result = source.copy()
    result.paste(source.crop((0, 0, WIDTH // 2, HEIGHT)), (shift, 0))
    result.paste(source.crop((WIDTH // 2, 0, WIDTH, HEIGHT)), (WIDTH // 2 - shift, 0))
    return result


def square_frame(source, time, duration):
    factor = 1.015 + .045 * (1 - math.cos(2 * math.pi * time / duration)) / 2
    zoomed = source.resize((round(WIDTH * factor), round(HEIGHT * factor)), Image.Resampling.BICUBIC)
    return ImageOps.fit(zoomed, (WIDTH, HEIGHT), method=Image.Resampling.BICUBIC)


def encode(ffmpeg, target, duration, frame, audio=None):
    command = [ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{WIDTH}x{HEIGHT}', '-r', str(FPS), '-i', '-']
    if audio:
        command += ['-i', str(audio), '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '128k']
    else:
        command += ['-an']
    command += ['-t', str(duration), '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(target)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as process:
        for i in range(round(duration * FPS)):
            process.stdin.write(frame(i / FPS).tobytes())
        process.stdin.close()
        if process.wait():
            raise RuntimeError(f'Encoding failed: {target}')


def make_sting(target):
    # A quiet, original four-note musical accent; basic sine tones and subtle harmonics.
    rate = 24000
    t = np.arange(rate * 2) / rate
    samples = np.zeros_like(t)
    for i, frequency in enumerate([220, 277.18, 329.63, 440]):
        elapsed = t - i * .17
        envelope = np.where(elapsed >= 0, (1 - np.exp(-np.maximum(elapsed, 0) * 55)) * np.exp(-np.maximum(elapsed, 0) * 3.7), 0)
        samples += envelope * (np.sin(2 * np.pi * frequency * elapsed) + .13 * np.sin(2 * np.pi * 2 * frequency * elapsed)) * .08
    samples *= np.minimum(1, (2-t)*9)
    with wave.open(str(target), 'wb') as out:
        out.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
        out.writeframes(np.int16(np.clip(samples, -1, 1) * 32767).tobytes())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--ffmpeg', required=True)
    args = parser.parse_args()
    ffmpeg = args.ffmpeg
    with tempfile.TemporaryDirectory(prefix='episode-media-') as tmp:
        prepare(ffmpeg, Path(tmp))


def prepare(ffmpeg, tmp):
    coconut = picture('coconut.webp')
    square = picture('square.webp')
    hits = attacks(ffmpeg, MEDIA / 'coconut-source.mp3', 5.2)
    run(ffmpeg, '-loglevel', 'error', '-i', MEDIA / 'coconut-source.mp3', '-t', '5.2', '-af', 'afade=t=out:st=5:d=0.2,loudnorm=I=-19:LRA=7:TP=-2', '-c:a', 'aac', '-b:a', '128k', tmp / 'coconut-clip.m4a')
    encode(ffmpeg, MEDIA / 'coconut.mp4', 5.2, lambda t: contact_frame(coconut, t, hits), tmp / 'coconut-clip.m4a')
    encode(ffmpeg, MEDIA / 'square.mp4', 3.5, lambda t: square_frame(square, t, 3.5))
    make_sting(tmp / 'sting.wav')
    inputs = [MEDIA / 'gravel-source.mp3', MEDIA / 'cloth-source.mp3', MEDIA / 'coconut-source.mp3', tmp / 'sting.wav']
    params = sum((['-i', p] for p in inputs), [])
    filter_graph = ';'.join([f'[{i}:a]atrim=start={"0.45" if i == 1 else "0"}:duration=2,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,apad=pad_dur=2,atrim=duration=2,afade=t=out:st=1.8:d=0.2[a{i}]' for i in range(4)]) + ';[a0][a1][a2][a3]concat=n=4:v=0:a=1,loudnorm=I=-20:LRA=7:TP=-2[final]'
    run(ffmpeg, '-loglevel', 'error', *params, '-filter_complex', filter_graph, '-map', '[final]', '-c:a', 'aac', '-b:a', '128k', MEDIA / 'finale-sound.m4a')
    frames = [picture(name) for name in ['finale-gravel.webp','finale-cloth.webp','finale-horse.webp','cover.webp']]
    def finale_frame(t):
        part = min(int(t // 2), 3)
        local = t - part * 2
        if part == 2:
            return contact_frame(frames[part], local, hits)
        return square_frame(frames[part], local, 2)
    encode(ffmpeg, MEDIA / 'finale.mp4', 8, finale_frame, MEDIA / 'finale-sound.m4a')
    print('Prepared 5.2-second coconut animation, 3.5-second loop, 8-second finale')


if __name__ == '__main__':
    main()
