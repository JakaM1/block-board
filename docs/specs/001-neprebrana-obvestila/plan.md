# Tehnični načrt

1. Uporabi projektni skill [change-vue-flow](../../../.agents/skills/change-vue-flow/SKILL.md) ter obstoječi pogled `AnnouncementsView.vue`.
2. Dodaj najemniku označeno potrditveno polje z lokalnim privzetim stanjem »izklopljeno«. Izpelji prikazan seznam iz `announcements`, vloge in polja `read_at`. Filtriranje poteka v SPA, API še naprej vrne avtorizirana obvestila v obstoječem vrstnem redu.
3. Ponovno uporabi `confirmRead` in Pinia store za oznake. Po uspešni potrditvi uporabi odgovor API za preračun seznama. Če s tem odstranimo kartico s fokusom, vrni fokus na potrditveno polje.
4. Ohrani odpiranje obvestila iz parametra poti. V Vitest pokrij vloge, prazne rezultate, neposredno povezavo in obnašanje med potrditvijo. Zaženi obe zbirki testov, oba linterja in gradnjo frontenda.

## Obseg

Zgodba uporablja obstoječi API in podatkovni model. Izbira filtra velja za trenutni obisk pogleda.
