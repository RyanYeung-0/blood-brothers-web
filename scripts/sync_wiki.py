#!/usr/bin/env python3
"""
Blood Brothers Fandom Wiki Content Sync Utility
Fetches Area metadata (flavor text, region, zones, monster lists, bosses) and image URLs
from https://bloodbrothersgame.fandom.com/api.php so you can easily expand the game's
story, regions, areas, NPCs, and familiar encounter tables.

Usage:
  python3 scripts/sync_wiki.py "Bone Meadow" "Blackhill" "Ubo Abo Bog" "Hellfire Gorge"
"""
import json
import re
import sys
import urllib.parse
import urllib.request

API_URL = "https://bloodbrothersgame.fandom.com/api.php"


def wiki_api(params):
    url = API_URL + "?" + urllib.parse.urlencode({**params, "format": "json"})
    req = urllib.request.Request(url, headers={"User-Agent": "BloodBrothersWebRevival/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read())


def parse_area_wikitext(title, text):
    def field(name):
        m = re.search(rf"\|\s*{re.escape(name)}\s*=\s*([^\n|}}]+)", text, re.IGNORECASE)
        return m.group(1).strip() if m else ""

    zones = []
    for zm in re.finditer(r"\{\{[Zz]one([\s\S]*?)\}\}", text):
        block = zm.group(1)
        fams = [m.group(1).strip() for m in re.finditer(r"\|\s*familiar\d+\s*=\s*([^\n|}}]+)", block) if m.group(1).strip()]
        boss_m = re.search(r"Boss[^|\n]*\{\{FTT\|([^}]+)\}\}", block, re.IGNORECASE)
        zones.append({
            "zone": re.search(r"zone_number\s*=\s*(\d+)", block).group(1) if re.search(r"zone_number\s*=\s*(\d+)", block) else str(len(zones) + 1),
            "familiars": fams,
            "boss": boss_m.group(1).strip() if boss_m else None,
        })

    return {
        "area": title,
        "region": field("region"),
        "flavorText": field("flavor_text"),
        "lastArea": field("Last area"),
        "nextArea": field("Next area"),
        "zones": zones,
    }


def main():
    areas = sys.argv[1:] or ["Bone Meadow", "Blackhill", "Ubo Abo Bog", "Hellfire Gorge", "Mantra Falls"]
    res = wiki_api({
        "action": "query",
        "prop": "revisions",
        "rvprop": "content",
        "rvslots": "main",
        "titles": "|".join(areas),
    })
    out = []
    for page in res["query"]["pages"].values():
        txt = page.get("revisions", [{}])[0].get("slots", {}).get("main", {}).get("*", "")
        if txt:
            out.append(parse_area_wikitext(page["title"], txt))
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
