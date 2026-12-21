---
title: "ghost apps"
slug: "ghostmd"
kind: "project"
summary: "Small keyboard-first Linux apps for Markdown, PDF and HTML files, written in Rust with GTK 4, because I wanted my documents to look like my terminal."
status: "In progress"
tags:
  - "Rust"
  - "GTK 4"
  - "GtkSourceView"
  - "MuPDF"
  - "WebKit"
  - "Linux"
date: "2026-12"
group: "Building and shaping systems"
level: "short"
team: false
image: ""
links:
  - label: "ghostmd"
    url: "https://github.com/coleRodneyMigisha/ghostmd"
  - label: "ghostpdf"
    url: "https://github.com/coleRodneyMigisha/ghostpdf"
  - label: "ghostweb"
    url: "https://github.com/coleRodneyMigisha/ghostweb"
order: 4.7
lab: true
stage: 2
visible: true
---

I read and write a lot of Markdown, and every editor I tried was either heavy or looked nothing like the terminal I live in. ghostmd opens a file in a reading view, Ctrl+E flips it to editing, and it takes its dark theme from my Ghostty colours.

It's built in Rust on GTK 4. Code blocks are highlighted by language and look like an editor pane, wide tables scroll sideways on their own, and a side panel browses folders with a filter. Saves are atomic and refuse to overwrite a file that changed on disk, and a clean buffer reloads itself when the file changes. It is ready for daily use. Split panes and a library index are still to come.

Two relatives have joined it. ghostpdf reads and marks up PDFs (highlights, notes, drawing, forms and signatures) and opens a second file beside the first. ghostweb is a small window for local HTML files.
