---
title: "the_wheel"
slug: "the-wheel"
kind: "project"
summary: "A Linux distribution for programmers, built from source with a friend, from the first compiler to an ISO that boots and installs."
status: "In progress"
tags:
  - "Linux From Scratch"
  - "Bash"
  - "C"
  - "Linux kernel"
  - "QEMU"
date: "2026-12"
group: "Building and shaping systems"
level: "full"
team: true
image: ""
links: []
order: 3.4
lab: true
stage: 2
visible: true
---

## Why

I wanted to know what is actually inside the system I work on every day. The surest way to find out was to build one.

## What we did

the_wheel starts from Linux From Scratch: a toolchain, then every package compiled from source, a hardened 6.18 kernel, an installer for both BIOS and UEFI machines and an Xfce desktop. It has its own small package manager, `elf` (because elves manage packages at the North Pole), compilers and runtimes for the languages we use, and semi-colon as its editor. Along the way we wrote the whole route down as eleven guides, theory and steps together, so that the next person can follow it.

## Where it stands

The 0.3 ISO passes its automated boot, install and desktop tests in virtual machines. It has not yet been tried on real hardware, and the release is still private.
