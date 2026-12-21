---
title: "maktaba"
slug: "maktaba"
kind: "project"
summary: "A search engine over my own books, notes and assignments, in Java, with page numbers, because I kept losing the page I half remembered."
status: "Completed"
tags:
  - "Java"
  - "BM25"
  - "SQLite"
  - "JDBC"
  - "Information retrieval"
date: "2026-12"
group: "Data and automation"
level: "full"
team: false
image: "/images/maktaba.jpg"
links:
  - label: "Code"
    url: "https://github.com/coleRodneyMigisha/maktaba"
order: 16
lab: true
stage: 4
demo: "maktaba"
visible: false
---

## Why

I have dozens of programming books and years of course notes as PDFs. When I remembered reading something, I could rarely find which book or page it was on.

## What I did

maktaba is a search engine I wrote from the parts up in Java 25, with only the JDK and two small libraries (the SQLite driver and a TOML reader), and no build tool. It splits every PDF into page-sized chunks, turns text into search terms, keeps an inverted index in SQLite, and ranks results with BM25, the formula many real search engines start from. Indexing runs on several threads, and re-indexing only touches files that changed. A result opens the PDF at the right page.

A Python version of the same design already existed, so I held the Java one to a strict target: the same index, and the same search output byte for byte. Getting there meant finding every place the two languages quietly disagree, from case folding of Turkish and Greek letters to rounding and JSON escapes.

## Evidence

On my 28 books, starting the largest files first cut a full index from 50.0 s to 46.0 s (medians of five runs). Start-up for a single search went from 0.64 s to 0.38 s after I unpacked the SQLite library once and added a class-data-sharing archive.

Against SQLite's built-in full-text search (FTS5) on the same books, my engine agreed on 79% of the top-10 results, but FTS5 answered in about 5 ms where mine took about 28 ms. Profiling showed almost none of that time was in Java: it was SQLite reading one row per posting. The data layout, not the language, decides the speed, which is also why the Python version is just as fast.

## Where it stands

I use it to find pages in my own library, and it feeds my books into Chapchap, my desktop question-answering app.
