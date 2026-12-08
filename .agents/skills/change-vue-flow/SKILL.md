---
name: change-vue-flow
description: Spremeni obstoječi uporabniški tok ali dodaj pogled v BlockBoard Vue SPA. Uporabi pri spremembah prikaza, filtrov, obrazcev, navigacije ali vedenja, vezanega na vlogo.
---

# Sprememba uporabniškega toka Vue

1. Preberi zgodbo v `docs/05-uporabniske-zgodbe.md`, pripadajočo specifikacijo in wireframe. V `frontend/src/router/index.ts` preveri poti, parametre in dovoljenja. Vlogo in stavbo vzemi iz `useAuthStore`.
2. Sledi podatkom od `src/api/` do pogleda. Za izpeljane sezname uporabi `computed` nad izvornim seznamom. Ob uspešni spremembi naj pogled in oznaka v meniju uporabljata osveženo stanje. Odjemalec API naj ostane na enem mestu.
3. Uporabi obstoječe komponente in razrede. Ohrani povezave neposredno na zapis, privzeti prikaz in obstoječi tok drugih vlog. Pri filtru loči prazen rezultat od praznega izvornega seznama. Uporabi poimenovane kontrolnike in preveri uporabo s tipkovnico.
4. Dodaj Vitest test ob pogledu ali komponenti. Namesti komponento prek `mount`, uporabi Pinio in po potrebi pomnilniški Vue Router. Nadomesti omrežni odjemalec in preveri rezultat prek uporabniških dejanj in izrisa. Pri potrditvi preveri spremembo stanja šele po odgovoru API.
5. Zaženi ciljni test z `docker compose exec -T web npm test -- <pot-testa>`, nato preverjanja iz `AGENTS.md`.
