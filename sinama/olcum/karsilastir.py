#!/usr/bin/env python3
"""İki ölçüm sonucunu yan yana koyar: python3 karsilastir.py once.json sonra.json"""
import json, sys
a, b = (json.load(open(x)) for x in sys.argv[1:3])
def satir(ad, x, y):
    if isinstance(x, (int, float)) and isinstance(y, (int, float)) and x:
        f = "%+.0f%%" % ((y - x) * 100.0 / x)
    else:
        f = ""
    print("| %s | %s | %s | %s |" % (ad, x, y, f))
print("| Ölçü | Önce | Sonra | Fark |\n| --- | --- | --- | --- |")
for k in a["yapi"]:
    satir(k, a["yapi"][k], b["yapi"].get(k))
for c in a["arayuz"]:
    for k in a["arayuz"][c]:
        satir(c + ": " + k, a["arayuz"][c][k], b["arayuz"].get(c, {}).get(k))
