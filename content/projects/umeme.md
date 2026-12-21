---
title: "umeme"
slug: "umeme"
kind: "project"
summary: "A battery and power-cut guard for my laptop that learns how long the battery really lasts, because power cuts kept catching me with unsaved work."
status: "Completed"
tags:
  - "Rust"
  - "SQLite"
  - "systemd"
  - "Linux kernel (C)"
  - "sysfs"
date: "2026-12"
group: "Building and shaping systems"
level: "full"
team: false
image: "/images/umeme.jpg"
links:
  - label: "Code"
    url: "https://github.com/coleRodneyMigisha/umeme"
  - label: "crates.io"
    url: "https://crates.io/crates/umeme"
order: 3.6
outcome: "published on crates.io, learns the real drain rate"
lab: true
stage: 4
demo: "umeme"
visible: true
---

## Why

Power cuts are common where I live, and my laptop's battery estimate was never right. More than once the laptop died in the middle of work I hadn't saved.

## What I did

umeme is a Rust service that reads the battery straight from Linux's `/sys`, every 30 seconds. It keeps the readings in SQLite and learns the real drain rate from pairs of nearby readings, instead of trusting the kernel's estimate. It acts at three levels: a warning at 20%, saving my work at 10% (it snapshots my git repositories without touching them), and a suspend at 5%. It runs as a systemd user service from login, and `umeme pause` turns it off for a while.

The decision of what to do at each level is one pure function, so every case is tested without a battery. I also wrote a small Linux kernel module in C that records the exact moment the charger is plugged in or pulled out, which taught me notifier chains, workqueues and locking in the kernel.


## Where it stands

I use it every day, and anyone can install it with `cargo install umeme` (it is published on crates.io). The kernel module is operational but optional and stays in C, because the Rust support in my distribution's kernel isn't usable for out-of-tree modules yet.
