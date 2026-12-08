---
title: "Chapchap"
slug: "chapchap"
kind: "project"
summary: "A tray app that answers quick questions with a short, cited answer, using a language model that runs on my own laptop."
status: "Running"
tags:
  - "Rust"
  - "llama.cpp"
  - "SearXNG"
  - "GNOME"
date: "2026-11"
group: "Intelligent systems"
level: "short"
team: false
image: ""
links: []
order: 4.4
visible: true
---

Opening a browser for a one-line question is how an afternoon disappears. Chapchap sits in the top bar: I type a question, it searches the web, reads the top two pages and answers in up to three sentences with links to its sources. The search service and a small model (Qwen3.5-2B) both run on the laptop. An answer takes about half a minute on its processor, and the idle tray icon uses under 10 MB of memory.

The same model server powers mwalimu, an offline teacher that answers from my own study notes and refuses what they don't cover.
