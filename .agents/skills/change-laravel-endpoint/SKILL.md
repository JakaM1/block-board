---
name: change-laravel-endpoint
description: Dodaj ali spremeni Laravel API končno točko v BlockBoard, vključno s preverjanjem članstva in vloge, validacijo, obliko odgovora in Pest testi.
---

# Sprememba končne točke Laravel

1. Preberi ustrezno zgodbo in ADR 0004–0007. Preveri sorodno pot v `backend/routes/api.php`, politiko in način, kako se vir povezuje s stavbo. Sanctumova prijava vzpostavi sejo, članstvo v stavbi pa določa vlogo.
2. Preveri politiko pri dostopu do vira in validiraj vhod po zgledu sorodne končne točke. Za prehod stanja uporabi namensko pot in obstoječo storitev. Če je sprememba večzapisna, obdrži transakcijsko mejo v storitvi.
3. Ohrani obliko odgovora sorodnih poti in ob spremembi pogodbe preveri vse klice v `frontend/src/api/`. Pravice uveljavi v API tudi, če SPA skrije pot ali gumb.
4. Dodaj Pest feature test v ustrezni podimenik `backend/tests/Feature/`. Ponovno uporabi tovarne ter `memberOf()` iz `tests/Pest.php`. Preveri dovoljen klic, zavrnitev napačne vloge ali članstva v drugi stavbi in, pri pisanju, stanje v bazi.
5. Zaženi ciljni test z `docker compose exec -T api php vendor/bin/pest tests/Feature/<test>.php`, nato preverjanja iz `AGENTS.md`.
