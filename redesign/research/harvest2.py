"""Collect portfolio URLs: GitHub repositories whose topic says 'portfolio' (or a related topic) and whose
'homepage' field is set. One JSON line per unique site -> urls.jsonl. Resumable: re-run to continue."""
import json, subprocess, sys, time
from pathlib import Path
from urllib.parse import urlparse

import os
TAG = os.environ.get("HARVEST_TAG", "")
OUT = Path(__file__).with_name(f"urls{TAG}.jsonl")
TOPICS = ["portfolio", "portfolio-website", "developer-portfolio", "personal-website", "personal-portfolio",
          "portfolio-site", "personal-site", "web-developer-portfolio", "resume-website", "portfolio-template",
          "data-science-portfolio", "machine-learning-portfolio", "ml-portfolio", "ai-portfolio",
          "computer-vision-portfolio", "data-engineer-portfolio", "rust-portfolio", "software-engineer-portfolio",
          "nextjs-portfolio", "react-portfolio", "astro-portfolio", "svelte-portfolio", "vue-portfolio",
          "portfolio-page", "dark-mode-portfolio", "minimal-portfolio", "developer-website", "cv-website"]
RANGES = ["2015-01-01..2018-12-31", "2019-01-01..2019-12-31", "2020-01-01..2020-12-31", "2021-01-01..2021-06-30", "2021-07-01..2022-06-30", "2022-07-01..2023-03-31",
          "2023-04-01..2023-12-31", "2024-01-01..2024-06-30", "2024-07-01..2024-12-31", "2025-01-01..2025-06-30",
          "2025-07-01..2025-12-31", "2026-01-01..2026-12-31"]
TOPICS = os.environ["HARVEST_TOPICS"].split(",") if os.environ.get("HARVEST_TOPICS") else TOPICS
seen = {}
if OUT.exists():
    for l in OUT.read_text().splitlines():
        r = json.loads(l); seen[r["host"]] = r
done_f = OUT.with_name(f"harvest_done{TAG}.txt")
done = set(done_f.read_text().split("\n")) if done_f.exists() else set()

def host(u):
    try:
        p = urlparse(u if "://" in u else "https://" + u)
        return (p.netloc.lower().removeprefix("www."), p.geturl())
    except Exception:
        return ("", "")

for topic in TOPICS:
    for rng in RANGES:
        key = f"{topic}|{rng}"
        if key in done:
            continue
        cmd = ["gh", "search", "repos"] + sum((["--topic", x] for x in topic.split("+")), []) + ["--created", rng, "--limit", "1000",
               "--json", "homepage,name,stargazersCount,language,createdAt"]
        for attempt in range(6):
            p = subprocess.run(cmd, capture_output=True, text=True)
            if p.returncode == 0:
                break
            time.sleep(30)
        else:
            print("gave up", key, p.stderr[:80], flush=True); continue
        rows = json.loads(p.stdout or "[]")
        new = 0
        for r in rows:
            h, u = host((r.get("homepage") or "").strip())
            if h in seen and topic not in seen[h]["topics"]:
                seen[h]["topics"].append(topic)
            if not h or "." not in h or h in seen or h in ("github.com", "gitlab.com", "linkedin.com", "youtube.com"):
                continue
            seen[h] = {"host": h, "url": u, "repo": r["name"], "stars": r["stargazersCount"],
                       "topics": [topic], "lang": r.get("language"),
                       "created": r["createdAt"][:10]}
            new += 1
        with OUT.open("w") as f:
            for r in seen.values():
                f.write(json.dumps(r) + "\n")
        done.add(key); done_f.write_text("\n".join(sorted(done)))
        print(f"{key}: {len(rows)} repos, {new} new, {len(seen)} total", flush=True)
