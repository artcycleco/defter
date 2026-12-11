"""test-oku.sh: ekle ve yanitla denetimi (calisma klasorunde veri/t.json). Kullanim: kontrol.py birles|yanitla"""
import json, sys
v = json.load(open("veri/t.json", encoding="utf-8"))
m = {str(x.get("id")): x for x in v["items"]}
if sys.argv[1] == "birles":
    k = m["K4"]
    assert k.get("title") and k.get("type"), "ekle maddenin eski alanlarini sildi"
    assert any(y.get("a") == "cunku" for y in k.get("yanitlar") or []), "kismi girdi birlesmedi"
elif sys.argv[1] == "yanitla":
    y = (m["K3"].get("yanitlar") or [])[-1]
    assert y["a"] == "Olur, ama Y daha okunakli" and "Z de olur mu" in y["q"], y
else:
    sys.exit("kontrol.py birles|yanitla")
