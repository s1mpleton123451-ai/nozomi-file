#!/usr/bin/env python3
"""Снимок статистики SoundCloud для блока «в цифрах».
Запуск: python3 tools/update-stats.py  -> пишет stats.json
Берёт все треки из tracks.json, включая фиты на чужих страницах (так считает и SoundCloud Artist Studio), читает публичные страницы треков."""
import json, re, sys, time, urllib.request, datetime, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
tracks = json.load(open(ROOT / "tracks.json"))
keys = ["playback_count", "likes_count", "reposts_count", "comment_count"]
tot = dict.fromkeys(keys, 0); n = 0; fails = []
for t in tracks:
    u = t["u"]
    try:
        req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
        html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore")
        m = re.search(r"window\.__sc_hydration\s*=\s*(\[.*?\]);</script>", html, re.S)
        sound = next(x["data"] for x in json.loads(m.group(1)) if x.get("hydratable") == "sound")
        for k in keys: tot[k] += sound.get(k) or 0
        n += 1
    except Exception as e:
        fails.append(u); print("не прочитан:", u, e, file=sys.stderr)
    time.sleep(0.4)
out = {"tracks": n, "plays": tot["playback_count"], "likes": tot["likes_count"],
       "reposts": tot["reposts_count"], "comments": tot["comment_count"],
       "date": datetime.date.today().isoformat()}
json.dump(out, open(ROOT / "stats.json", "w"), ensure_ascii=False)
print(out, "ошибок:", len(fails))
