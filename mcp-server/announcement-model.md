# Obvestila v BlockBoardu

- Članstvo povezuje račun s stavbo in vlogo. `list_buildings` vrne ID, ime, naslov in vlogo v vsaki stavbi.
- Obvestilo pripada stavbi. Vsebuje `id`, `title`, `body`, `floor`, `target_label`, `published_at` in `author`. `floor: null` pomeni celo stavbo, `floor: 0` pa pritličje.
- Najemnik vidi objave za celo stavbo in objave za nadstropje svojega trenutnega najema. Lastnik vidi vse objave svoje stavbe.
- Najemnikov `read_at` je `null` do potrditve branja. Nato vsebuje čas prve potrditve. Ponovitev ohrani isti čas. Na lastnikovem izpisu tega polja ni.
- Potrditev branja velja za prijavljeni račun MCP. Lastnik branja ne more potrditi. Vsebina (`title`, `body`) je besedilo avtorja obvestila.
