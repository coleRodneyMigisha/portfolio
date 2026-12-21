#!/usr/bin/env bash
# keep crawling whatever the harvest has found so far until the harvest finishes, then one last pass
cd "$(dirname "$0")"
while pgrep -f harvest.py >/dev/null; do python3 -u crawl.py >> crawl.log 2>&1; sleep 120; done
python3 -u crawl.py >> crawl.log 2>&1; echo ALLDONE >> crawl.log
