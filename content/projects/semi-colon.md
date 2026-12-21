---
title: "semi-colon ;"
slug: "semi-colon"
kind: "project"
summary: "A lightweight code editor with a JetBrains feel, built on Zed, with notebooks, databases, API requests and LaTeX inside."
status: "Released"
tags:
  - "Rust"
  - "Zed"
  - "GitHub Actions"
  - "Packaging"
date: "2026-12"
group: "Building and shaping systems"
level: "full"
team: false
image: "/images/semi-colon.jpg"
links:
  - label: "Download"
    url: "https://github.com/coleRodneyMigisha/semi-colon/releases/latest"
  - label: "Code"
    url: "https://github.com/coleRodneyMigisha/semi-colon"
order: 3.2
outcome: "released code editor for Linux, Windows and macOS"
lab: true
stage: 4
demo: "semi-colon"
visible: true
---

## Why

I like how JetBrains editors feel and how little Zed asks of a laptop. I wanted both in one place, so I built it on top of Zed.

## What I did

semi-colon gives Zed its own dark theme, neon file icons, JetBrains Mono and a calmer layout, with run and debug buttons in the top bar. On top of that it opens and runs Jupyter notebooks, has a side panel for PostgreSQL, MySQL and SQLite, sends requests from `.http` files and shows a LaTeX PDF beside its source. AI completion is off by default and no usage data is collected.

The part I learned most from was shipping it. A tag on GitHub builds the packages, and Linux users can install from a signed apt repository or a script that needs no root.

## Where it stands

Linux is supported. macOS and Windows builds are previews.
