"""test-oku.sh: ince sayfa denetimi (calisma klasorunde out/t.html). Maddeler sayfada, kod ve stil ayri dosyada."""
import glob, json, re
h = open("out/t.html", encoding="utf-8").read()
m = re.search(r'id="defter">\n(.*?)\n</script>', h, re.S)
d = json.loads(m.group(1).replace("<\\/", "</"))
assert d.get("items"), "sayfada madde yok"
js, css = re.search(r'src="(defter-[0-9a-f]+\.js)"', h), re.search(r'href="(defter-[0-9a-f]+\.css)"', h)
assert js and css, "kod ya da stil baglantisi yok"
assert glob.glob("out/" + js.group(1)) and glob.glob("out/" + css.group(1)), "kod ya da stil dosyasi yazilmadi"
assert "function render" not in h and len(h) < 60000, "kod sayfanin icinde"
