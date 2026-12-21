"""Fetch each portfolio home page ONCE and keep only measurements (no page content is stored).
Reads urls.jsonl, appends to features.jsonl. Resumable. Static HTML only: no JavaScript is run, so
`text_len` tells you how much a visitor (or a recruiter's link preview) sees before any script runs."""
import json, re, sys, time, ssl, gzip, zlib
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import URLError

HERE = Path(__file__).parent
URLS, OUT = HERE / "urls.jsonl", HERE / "features.jsonl"
UA = "portfolio-design-research/1.0 (one request per site; design survey)"
MAX = 600_000
CTX = ssl.create_default_context()

def has(h, *pats): return any(re.search(p, h, re.I) for p in pats)

def analyse(rec, html, raw_len, status, final, secs):
    low = html.lower()
    body = re.sub(r"<(script|style|svg|noscript)[\s\S]*?</\1>", " ", html, flags=re.I)
    text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", body)).strip()
    h1 = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", html, re.I)
    h1t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h1.group(1))).strip()[:140] if h1 else ""
    title = re.search(r"<title[^>]*>([\s\S]*?)</title>", html, re.I)
    nav = re.findall(r"<nav[\s\S]*?</nav>", html, re.I)
    labels = []
    for n in nav[:2]:
        for a in re.findall(r"<a[^>]*>([\s\S]*?)</a>", n, re.I):
            t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", a)).strip().lower()
            if 0 < len(t) <= 24: labels.append(t)
    scripts = re.findall(r"<script\b[^>]*>", html, re.I)
    ext = [s for s in scripts if "src=" in s.lower()]
    inline_js = sum(len(m) for m in re.findall(r"<script\b(?![^>]*src=)[^>]*>([\s\S]*?)</script>", html, re.I))
    tc = re.search(r'name=["\']theme-color["\'][^>]*content=["\']([^"\']+)', html, re.I)
    cs = re.search(r'name=["\']color-scheme["\'][^>]*content=["\']([^"\']+)', html, re.I)
    gen = re.search(r'name=["\']generator["\'][^>]*content=["\']([^"\']+)', html, re.I)
    fw = []
    for name, pats in {
        "next": [r"/_next/", r"__NEXT_DATA__"], "gatsby": [r"gatsby", r"___gatsby"], "astro": [r"astro-island", r"astro-[a-z0-9]{8}", r'generator[^>]*astro'],
        "nuxt": [r"/_nuxt/", r"__NUXT__"], "sveltekit": [r"sveltekit", r"svelte-[a-z0-9]{6}"], "vue": [r"data-v-[0-9a-f]{6}", r"vue"],
        "angular": [r"ng-version", r"<app-root"], "react_spa": [r'<div id="root"'], "vite": [r"/assets/index-[A-Za-z0-9_-]+\.js", r"type=\"module\" crossorigin"],
        "wordpress": [r"wp-content", r"wp-includes"], "webflow": [r"webflow"], "wix": [r"wixstatic", r"wix\.com"], "squarespace": [r"squarespace"],
        "framer": [r"framer\.com", r"framerusercontent"], "hugo": [r"generator[^>]*hugo"], "jekyll": [r"generator[^>]*jekyll", r"jekyll"],
        "docusaurus": [r"docusaurus"], "carrd": [r"carrd\.co"], "notion": [r"notion\.so", r"super\.so", r"notion-"], "bootstrap": [r"bootstrap"],
        "tailwind": [r"tailwind", r'class="[^"]*\b(flex|grid|px-\d|py-\d|text-(sm|lg|xl)|bg-(black|white|gray|slate|zinc|neutral))\b'],
    }.items():
        if has(html, *pats): fw.append(name)
    heavy = [n for n, p in {"three": [r"three(\.min)?\.js", r"three\.module", r"@react-three", r"/three@"], "webgl": [r"webgl", r"getContext\(['\"]webgl"],
        "canvas": [r"<canvas"], "gsap": [r"gsap"], "lottie": [r"lottie"], "particles": [r"particles(\.min)?\.js", r"tsparticles"],
        "framer_motion": [r"framer-motion"], "smooth_scroll": [r"lenis", r"locomotive", r"smooth-scrollbar"], "spline": [r"spline\.design", r"splinetool"],
        "video_bg": [r"<video[^>]*autoplay"], "cursor_fx": [r"custom-cursor", r"cursor-follower", r"cursor-dot"]}.items() if has(html, *p)]
    dark_sig = []
    if cs and "dark" in cs.group(1).lower(): dark_sig.append("meta_color_scheme")
    if "prefers-color-scheme" in low: dark_sig.append("media_query")
    if re.search(r'<html[^>]*(class|data-theme|data-mode)=["\'][^"\']*dark', html, re.I): dark_sig.append("html_dark")
    if has(html, r"theme-toggle", r"toggle-theme", r"dark-?mode", r"themetoggle", r"next-themes"): dark_sig.append("toggle")
    tcv = tc.group(1).strip().lower() if tc else ""
    sections = [s for s, p in {"about": [r">\s*about"], "projects": [r">\s*(projects|selected work|my work|work)\s*<", r"id=[\"']projects"], "skills": [r">\s*(skills|tech stack|technologies)"],
        "experience": [r">\s*(experience|work experience)"], "education": [r">\s*education"], "blog": [r">\s*(blog|writing|articles|posts)\s*<"],
        "contact": [r">\s*(contact|get in touch)"], "testimonials": [r"testimonial"], "publications": [r">\s*(publications|research|papers)"]}.items() if has(html, *p)]
    cta = [w for w, p in {"hire_me": [r"hire me", r"available for", r"open to work", r"open for"], "contact": [r"contact me", r"get in touch", r"let'?s (talk|work|connect)"],
        "resume": [r"resume", r"\bcv\b", r"curriculum"], "email": [r"mailto:"], "download": [r"download"]}.items() if has(html, *p)]
    return {
        "host": rec["host"], "url": rec["url"], "final": final, "status": status, "secs": round(secs, 2), "html_bytes": raw_len, "truncated": raw_len >= MAX,
        "lang": (re.search(r"<html[^>]*\blang=[\"']([a-zA-Z-]+)", html) or [None, None])[1],
        "viewport": bool(re.search(r'name=["\']viewport', html, re.I)), "title": (re.sub(r"\s+", " ", title.group(1)).strip()[:90] if title else ""),
        "h1": h1t, "text_len": len(text), "frameworks": fw, "generator": gen.group(1)[:40] if gen else "",
        "scripts": len(scripts), "ext_scripts": len(ext), "inline_js_bytes": inline_js, "css_links": len(re.findall(r'<link[^>]*rel=["\']stylesheet', html, re.I)),
        "inline_css_bytes": sum(len(m) for m in re.findall(r"<style[^>]*>([\s\S]*?)</style>", html, re.I)),
        "imgs": len(re.findall(r"<img\b", html, re.I)), "lazy_imgs": len(re.findall(r'loading=["\']lazy', html, re.I)), "videos": len(re.findall(r"<video\b", html, re.I)),
        "iframes": len(re.findall(r"<iframe\b", html, re.I)), "webfonts": len(re.findall(r"fonts\.googleapis|fonts\.bunny|@font-face|\.woff2?", html, re.I)),
        "fonts": sorted(set(m.strip(" '\"") for m in re.findall(r"fonts\.googleapis\.com/css2?\?family=([A-Za-z+]+)", html)))[:4],
        "heavy": heavy, "dark_signals": dark_sig, "theme_color": tcv, "nav": labels[:10], "sections": sections, "cta": cta,
        "links": {"github": "github.com/" in low, "linkedin": "linkedin.com/" in low, "twitter": bool(re.search(r"twitter\.com/|x\.com/", low)), "pdf_cv": bool(re.search(r'href=["\'][^"\']+\.pdf', html, re.I)),
                  "live_demo": bool(re.search(r"live demo|view demo|try it|\bdemo\b|live site|view live|visit site", low)), "blog": "blog" in low},
        "cards": len(re.findall(r"<article\b", html, re.I)),
    }

def fetch(rec):
    t0 = time.time()
    req = Request(rec["url"], headers={"User-Agent": UA, "Accept": "text/html", "Accept-Encoding": "gzip, deflate"})
    try:
        with urlopen(req, timeout=25, context=CTX) as r:
            raw = r.read(MAX)
            enc = r.headers.get("Content-Encoding", "")
            status, final = r.status, r.geturl()
            ctype = r.headers.get("Content-Type", "")
        try:
            if "gzip" in enc: raw = gzip.decompress(raw)
            elif "deflate" in enc: raw = zlib.decompress(raw)
        except Exception:
            pass
        if "html" not in ctype.lower() and b"<html" not in raw[:2000].lower():
            return {"host": rec["host"], "error": "not html"}
        return analyse(rec, raw.decode("utf-8", "replace"), len(raw), status, final, time.time() - t0)
    except Exception as e:
        return {"host": rec["host"], "error": type(e).__name__ + ": " + str(e)[:60]}

def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 10**9
    done = set()
    if OUT.exists():
        for l in OUT.read_text().splitlines():
            try:
                r = json.loads(l)
                transient = any(k in r.get("error", "") for k in ("timed out", "Temporary failure", "RemoteDisconnected", "handshake", "reset", "EOF"))
                if not transient: done.add(r["host"])
            except Exception: pass
    todo, seenh = [], set()
    for f in sorted(HERE.glob("urls*.jsonl")):
        for l in f.read_text().splitlines():
            r = json.loads(l)
            if r["host"] not in seenh:
                seenh.add(r["host"]); todo.append(r)
    todo = [r for r in todo if r["host"] not in done][:limit]
    print(f"{len(todo)} to fetch, {len(done)} done", flush=True)
    n = ok = 0
    with ThreadPoolExecutor(int(__import__('os').environ.get('CRAWL_THREADS', '20'))) as ex, OUT.open("a") as out:
        for f in as_completed([ex.submit(fetch, r) for r in todo]):
            res = f.result(); n += 1; ok += "error" not in res
            out.write(json.dumps(res) + "\n"); out.flush()
            if n % 100 == 0: print(f"{n} fetched, {ok} ok", flush=True)
    print(f"finished: {n} fetched, {ok} ok", flush=True)

if __name__ == "__main__":
    main()
