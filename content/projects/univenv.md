---
title: "univenv"
slug: "univenv"
kind: "project"
summary: "One shared store for every project's packages on my laptop, so the same library is never saved twice and projects nobody touches clean themselves up."
status: "Completed"
tags:
  - "Rust"
  - "Python"
  - "JavaScript"
  - "Java"
  - "systemd"
date: "2026-12"
group: "Building and shaping systems"
level: "full"
team: false
image: "/images/univenv.jpg"
links:
  - label: "Code"
    url: "https://github.com/coleRodneyMigisha/univenv"
order: 3.7
outcome: "saves 2.3 GB across 24 projects on Cole's laptop"
lab: true
stage: 4
demo: "univenv"
visible: false
---

## Why

My disk was 97% full and a lot of it was copies of the same libraries: every Python project had its own PyTorch or NumPy, every JavaScript project its own `node_modules`. I wanted each version stored once, and old projects to stop taking space.

## What I did

univenv is a command-line tool in Rust. Each Python package version is kept once in a shared store, and a project's virtual environment holds only a small file that points to it. uv does the version resolving. For JavaScript it sets up pnpm so every package is stored once and hard-linked into each project. Java projects get their jars the same way through Coursier, and Rust projects get `cargo clean` when idle.

A daily timer warns when something has not been used for 25 days and cleans it at 30. Nothing is lost: `univenv restore` brings it back without the internet. Converting an existing project is all-or-nothing: it checks that the same imports still work afterwards and puts everything back if they do not. It also starts new projects from templates.

## Evidence

On my own machine it manages 24 projects. The shared store holds 5.4 GB that separate copies would make 7.8 GB, a saving of 2.3 GB, and the nine JavaScript projects share one 1.0 GB package store instead of 1.6 GB of separate folders. Using it on my real projects found bugs the tests had missed: packages that split one folder across several downloads (PySide6) stopped importing until univenv learned to merge them.

## Where it stands

I use it for every new project, and the code and tests are public.
