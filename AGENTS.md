# Delo na BlockBoard

BlockBoard je aplikacija za najeme, obveznosti, rezervacije, okvare in obvestila. Vloga uporabnika velja v okviru članstva v izbrani stavbi.

## Namestitev in zagon

Iz korena repozitorija z Docker Compose. Če `backend/.env` še ne obstaja, v PowerShellu zaženi `Copy-Item backend/.env.example backend/.env` ali v POSIX lupini `cp backend/.env.example backend/.env`. Obstoječo lokalno konfiguracijo pusti pri miru.

```sh
docker compose build api
docker compose run --rm api composer install
docker compose run --rm --no-deps web npm ci
docker compose up -d
docker compose exec api php artisan key:generate
docker compose exec api php artisan migrate --seed
```

`key:generate` in začetni uvoz demo podatkov izvedi pri prvem zagonu praznega lokalnega okolja. Podrobnosti o predlogi `backend/.env.example`, demo računih in storitvah so v [README](README.md#lokalni-zagon). SPA je na `http://localhost:5173`, API na vratih 8000, Mailpit na 8025.

## Preverjanje pred oddajo

Sam zaženi oba linterja in obe zbirki testov. Pri spremembi Vue ali TypeScript zaženi tudi gradnjo. Zabeleži izide in dejanske blokade v opisu PR.

```sh
docker compose exec -T web npm run lint
docker compose exec -T api php vendor/bin/pint --test
docker compose exec -T web npm test
docker compose exec -T api php vendor/bin/pest
docker compose exec -T web npm run build
```

Če že imaš lokalna PHP 8.4 in Node 24, zaženi iste ukaze neposredno v `backend/` oziroma `frontend/`, z odvisnostmi iz `composer install` in `npm ci`. Pest potrebuje izključno ločeno lokalno PostgreSQL bazo `blockboard_test`. Pri uporabi Compose jo ustvari začetni skript storitve `db`.

## Kje začeti

- `frontend/src/` vsebuje Vue poglede, skupne komponente, Pinia shrambe, odjemalce API in poti. Vitest testi `*.test.ts` so ob testiranih datotekah.
- `backend/routes/api.php` in `backend/app/` vsebujejo Laravel API, Eloquent modele, politike in storitve. Pest testi so v `backend/tests/`.
- Pred funkcionalno spremembo preberi [uporabniške zgodbe](docs/05-uporabniske-zgodbe.md) in pripadajočo specifikacijo v [docs/specs/](docs/specs/). Pred posegom v zaslon poglej [wireframe](docs/06-wireframes.md). Pred spremembo pravic, modela ali arhitekture preberi povezane [ADR](docs/adr/) in [podatkovni model](docs/03-podatkovni-model.md).
- Pri spremembi uporabniškega toka uporabi [change-vue-flow](.agents/skills/change-vue-flow/SKILL.md), pri API-ju pa [change-laravel-endpoint](.agents/skills/change-laravel-endpoint/SKILL.md).

## Konvencije

- Vue uporablja Composition API in `<script setup lang="ts">`. Komponente in pogledi imajo imena PascalCase, funkcije in spremenljivke camelCase. Besedilo za uporabnika je slovensko. Ponovno uporabi obstoječe komponente, formaterje in odjemalce iz `src/api/`. Tudi testi morajo upoštevati cilj ES2022 iz `frontend/tsconfig.json`.
- Laravel uporablja imenske prostore PSR-4 in Pint. Avtorizacijo preveri prek politik na API-ju. Poslovna pravila sodijo v storitve. Ohrani uveljavljene oblike JSON in imena atributov snake_case.
- Razvijaj na ločeni veji. V `main` združi prek pregledanega PR z zelenimi opravili `lint`, `build` in `test`.

## Varnost in potrditve

- Izrecno potrditev zahtevajo spremembe migracij, `.github/workflows/`, konfiguracije okolij (`.env.example`, datoteke Compose in produkcijske namestitve) ter pravil in nastavitev agenta. Za demo in teste uporabljaj lokalne podatke.
- Ne odpiraj lokalnih datotek `.env`, zasebnih ključev, `auth.json` ali drugih poverilnic. Uporabi javno predlogo. Profil v `.codex/config.toml` omeji branje in pisanje občutljivih poti pri ukazih v peskovniku.
- Projektna pravila blokirajo običajne oblike `rm -rf`, prisilnega `git push` in `git reset --hard`. Pravila ukazov in hooki veljajo v zaupanja vrednem projektu. Za nevarne ukaze ne uporabi ovojnic ali izvajanja mimo peskovnika.
- Playwright MCP je nastavljen za lokalni demo. Seznam dovoljenih orodij zajema običajne interakcije z brskalnikom. Z njim ne odpiraj produkcijskih sej ali lokalnih skrivnosti.
- Za BlockBoard MCP uporabi namenski račun najemnika in navodila v [mcp-server/README.md](mcp-server/README.md). Po spremembi integracije preveri branje in zapis prek lokalnega API-ja. V opis PR zapiši orodja, ki si jih poklical, in njihov izid brez poverilnic.
- Hook po popravku `apply_patch` preveri spremenjene datoteke ESLint/Pint. Celotna preverjanja zgoraj ostanejo obvezna.
