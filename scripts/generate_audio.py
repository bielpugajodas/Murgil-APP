#!/usr/bin/env python3
"""Generate the audio clips of every unit with the HiTZ voices (aHoTTS).

    git clone https://github.com/hitz-zentroa/aHoTTS ../aHoTTS
    python3 scripts/generate_audio.py ../aHoTTS                    # only missing clips
    python3 scripts/generate_audio.py ../aHoTTS --only eu/19 gl/02  # redo these

Voice models are downloaded from huggingface.co/HiTZ on first use. Needs ffmpeg.
After correcting a sentence, redo its clip with --only.
"""
import argparse
import json
import pathlib
import subprocess
import tempfile
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICES = {
    "ca": {"f": "ona", "m": "pau"},
    "gl": {"f": "sabela", "m": "iago"},
    "eu": {"f": "maider", "m": "antton"},
}
DICTS = {
    "ca": "-HDic=./ahotts/dicts/ca/espeak-ng-data",
    "gl": "-HDicDB=./ahotts/dicts/gl/cotovia",
    "eu": "-HDic=./ahotts/dicts/eu/eu_dicc",
}
MALE_CHARACTERS = {"Pau", "Brais"}
# First-person sentences of Pau and Brais; the other sentences alternate voices.
MALE_SENTENCES = {13, 18}


def voice_for(clip: dict) -> str:
    if "who" in clip:
        return "m" if clip["who"] in MALE_CHARACTERS else "f"
    if clip["id"] in MALE_SENTENCES:
        return "m"
    return "m" if clip["id"] % 3 == 2 else "f"


def model_path(tts: pathlib.Path, lang: str, voice: str) -> str:
    folder = tts / "ahotts" / "voices" / lang / voice
    if not (folder / "vits.onnx").exists():
        folder.mkdir(parents=True, exist_ok=True)
        part = folder / "vits.part"
        url = f"https://huggingface.co/HiTZ/TTS-{lang}_{voice}/resolve/main/vits.onnx"
        urllib.request.urlretrieve(url, part)
        part.rename(folder / "vits.onnx")
    return f"./ahotts/voices/{lang}/{voice}"


def synthesize(tts: pathlib.Path, lang: str, voice: str, text: str, out: pathlib.Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    encoding = "latin-1" if lang == "eu" else "utf-8"
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / "clip.wav"
        subprocess.run(
            ["./ahotts/tts", f"-Lang={lang}", "-Method=Vits", DICTS[lang],
             f"-voice_path={model_path(tts, lang, voice)}", str(wav)],
            input=(text.replace("’", "'") + "\n").encode(encoding),
            cwd=tts, check=True, stdout=subprocess.DEVNULL,
        )
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", "loudnorm=I=-18:TP=-2",
             "-ar", "24000", "-ac", "1", "-b:a", "48k", str(out)],
            check=True,
        )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("ahotts", type=pathlib.Path)
    parser.add_argument("--only", nargs="*", default=[])
    opt = parser.parse_args()
    for path in sorted((ROOT / "content").glob("unit-*.json")):
        unit = json.loads(path.read_text("utf-8"))
        clips = [(f"{p['id']:02d}", p) for p in unit["phrases"]]
        clips += [(f"d{i + 1}", line) for i, line in enumerate(unit["dialogue"])]
        for lang in VOICES:
            for name, clip in clips:
                out = ROOT / "content" / "audio" / str(unit["id"]) / lang / f"{name}.mp3"
                redo = f"{lang}/{name}" in opt.only
                if (opt.only and not redo) or (out.exists() and not redo):
                    continue
                synthesize(opt.ahotts.resolve(), lang, VOICES[lang][voice_for(clip)], clip[lang], out)
                print(out.relative_to(ROOT), clip[lang], flush=True)


if __name__ == "__main__":
    main()
