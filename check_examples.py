"""Check that every video in examples.json still exists and allows embedding.

Uses YouTube's oEmbed endpoint. It does not detect regional blocks.
Exits with status 1 if any video fails.
"""
import argparse
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

REASONS = {401: "embedding disabled", 403: "private or restricted", 404: "not found"}


def check(video_id):
    watch_url = f"https://www.youtube.com/watch?v={video_id}"
    url = "https://www.youtube.com/oembed?" + urllib.parse.urlencode({"format": "json", "url": watch_url})
    try:
        with urllib.request.urlopen(url, timeout=10):
            return None
    except urllib.error.HTTPError as e:
        return f"HTTP {e.code} ({REASONS.get(e.code, 'unknown')})"
    except OSError as e:
        return f"request failed: {e}"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", default="examples.json")
    args = parser.parse_args()

    with open(args.input, encoding="utf-8") as f:
        data = json.load(f)
    videos = [v for s in data["songs"] for v in s["references"] + s["versions"]]
    with ThreadPoolExecutor(8) as pool:
        results = list(pool.map(lambda v: check(v["youtube_id"]), videos))
    failed = [(v, r) for v, r in zip(videos, results) if r]
    for v, reason in failed:
        print(f"{v['youtube_id']}  {reason}  {v['title']}")
    print(f"{len(videos) - len(failed)} of {len(videos)} videos OK")
    sys.exit(bool(failed))
