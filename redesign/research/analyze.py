"""Turn features.jsonl (+ urls*.jsonl) into summary.json and a plain table report."""
import json, statistics as st, collections, re
from pathlib import Path
H = Path(__file__).parent
meta = {}
for f in H.glob("urls*.jsonl"):
    for l in f.read_text().splitlines():
        r = json.loads(l); m = meta.setdefault(r["host"], {"topics": set(), "stars": 0, "created": r["created"]})
        m["topics"].update(r["topics"]); m["stars"] = max(m["stars"], r["stars"])
last = {}
for l in (H / "features.jsonl").read_text().splitlines():
    r = json.loads(l); last[r["host"]] = r
tried = len(last); rows = [r for r in last.values() if "error" not in r and r.get("status") == 200]
errs = collections.Counter(re.sub(r"[:(].*", "", r.get("error", "")) for r in last.values() if "error" in r)
COHORT = {"machine-learning", "data-science", "computer-vision", "deep-learning", "rust", "linux", "artificial-intelligence", "data-engineering", "robotics", "cpp", "c"}
def cohort(r): return bool(meta[r["host"]]["topics"] & {f"portfolio+{c}" for c in COHORT})
def pct(n, d): return round(100 * n / d, 1) if d else 0
def med(xs): return round(st.median(xs)) if xs else 0
def block(rs):
    n = len(rs); out = {"n": n}
    if not n: return out
    out["html_kb_median"] = round(med([r["html_bytes"] for r in rs]) / 1024, 1)
    out["scripts_median"] = med([r["scripts"] for r in rs])
    out["inline_js_kb_median"] = round(med([r["inline_js_bytes"] for r in rs]) / 1024, 1)
    out["imgs_median"] = med([r["imgs"] for r in rs])
    out["empty_without_js_pct"] = pct(sum(r["text_len"] < 200 for r in rs), n)
    out["viewport_pct"] = pct(sum(r["viewport"] for r in rs), n)
    out["dark_signal_pct"] = pct(sum(bool(r["dark_signals"]) for r in rs), n)
    out["dark_toggle_pct"] = pct(sum("toggle" in r["dark_signals"] for r in rs), n)
    out["heavy_pct"] = pct(sum(bool(set(r["heavy"]) & {"three", "webgl", "particles", "spline", "lottie", "canvas", "gsap", "smooth_scroll", "cursor_fx", "video_bg"}) for r in rs), n)
    out["three_webgl_pct"] = pct(sum(bool(set(r["heavy"]) & {"three", "webgl", "spline"}) for r in rs), n)
    fw = collections.Counter(f for r in rs for f in r["frameworks"])
    out["frameworks_pct"] = {k: pct(v, n) for k, v in fw.most_common(14)}
    hv = collections.Counter(f for r in rs for f in r["heavy"])
    out["heavy_pct_by_kind"] = {k: pct(v, n) for k, v in hv.most_common(10)}
    sec = collections.Counter(s for r in rs for s in r["sections"]); out["sections_pct"] = {k: pct(v, n) for k, v in sec.most_common()}
    cta = collections.Counter(s for r in rs for s in r["cta"]); out["cta_pct"] = {k: pct(v, n) for k, v in cta.most_common()}
    lk = collections.Counter(k for r in rs for k, v in r["links"].items() if v); out["links_pct"] = {k: pct(v, n) for k, v in lk.most_common()}
    nav = collections.Counter(l for r in rs for l in set(r["nav"])); out["nav_labels_top"] = nav.most_common(14)
    out["nav_items_median"] = med([len(r["nav"]) for r in rs if r["nav"]])
    h1 = [r["h1"].lower() for r in rs if r["h1"]]
    out["h1_present_pct"] = pct(len(h1), n)
    out["h1_first_person_pct"] = pct(sum(bool(re.search(r"\b(i'?m|i am|hi|hello|hey)\b", h)) for h in h1), len(h1))
    out["h1_role_word_pct"] = pct(sum(bool(re.search(r"developer|engineer|designer|scientist|student|programmer", h)) for h in h1), len(h1))
    fonts = collections.Counter(f for r in rs for f in r["fonts"]); out["google_fonts_top"] = fonts.most_common(8)
    out["webfont_pct"] = pct(sum(r["webfonts"] > 0 for r in rs), n)
    tc = [r["theme_color"] for r in rs if r["theme_color"]]; out["theme_color_set_pct"] = pct(len(tc), n)
    def dark_hex(h):
        m = re.fullmatch(r"#([0-9a-f]{6}|[0-9a-f]{3})", h)
        if not m: return None
        x = m.group(1); x = "".join(c * 2 for c in x) if len(x) == 3 else x
        r_, g_, b_ = (int(x[i:i + 2], 16) for i in (0, 2, 4)); return (0.2126 * r_ + 0.7152 * g_ + 0.0722 * b_) < 90
    dk = [dark_hex(h) for h in tc]; dk = [d for d in dk if d is not None]
    out["theme_color_dark_pct_of_set"] = pct(sum(dk), len(dk))
    out["live_demo_link_pct"] = pct(sum(r["links"]["live_demo"] for r in rs), n)
    out["secs_median"] = round(st.median([r["secs"] for r in rs]), 2)
    return out
res = {"urls_found": len(meta), "sites_tried": tried, "sites_read_ok": len(rows), "errors": dict(errs.most_common(6)), "all": block(rows), "cohort": block([r for r in rows if cohort(r)])}
# does heaviness go with slow / failed loads?
hv = [r for r in rows if set(r["heavy"]) & {"three", "webgl", "spline", "particles"}]; lt = [r for r in rows if r not in hv]
res["heavy_vs_light_fetch_secs"] = {"heavy_median": round(st.median([r["secs"] for r in hv]), 2) if hv else None, "light_median": round(st.median([r["secs"] for r in lt]), 2) if lt else None}
res["bytes_bucket_pct"] = {"<20KB": pct(sum(r["html_bytes"] < 20e3 for r in rows), len(rows)), "20-100KB": pct(sum(20e3 <= r["html_bytes"] < 100e3 for r in rows), len(rows)), ">100KB": pct(sum(r["html_bytes"] >= 100e3 for r in rows), len(rows))}
(H / "summary.json").write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1)[:3500])
