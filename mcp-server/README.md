# BlockBoard MCP

Lokalni strežnik uporablja [uradni TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk/tree/v1.x) in transport `stdio`. Agent zažene Node proces. Strežnik se prijavi z obstoječo prijavo Laravel Sanctum in kliče BlockBoardov API. Piškotki seje so v pomnilniku procesa.

## Zagon

1. Zaženi lokalni [BlockBoard](../README.md#lokalni-zagon) z demo podatki. Preveri ID demo stavbe, na primer z `docker compose exec -T api php artisan tinker --execute='dump(App\Models\Building::pluck("name", "id"));'`.
2. V korenu repozitorija nastavi `BLOCKBOARD_MCP_EMAIL` na nov e-naslov za račun agenta in `BLOCKBOARD_MCP_PASSWORD` na unikatno geslo (16–72 bajtov). Poverilnici nastavi v okolju procesa, iz katerega zaženeš tako Docker Compose kot agenta. Nato ustvari račun. V primeru spodaj zamenjaj `1` z ID-jem svoje stavbe.

   ```sh
   docker compose exec -T -e BLOCKBOARD_MCP_EMAIL -e BLOCKBOARD_MCP_PASSWORD api php artisan mcp:create-tenant 1
   ```

   Ukaz ustvari nov račun in članstvo najemnika. Če je e-naslov že uporabljen, ukaz zavrne ustvarjanje. Račun brez najema vidi obvestila za celo stavbo.

3. Z Node.js 22 ali novejšim namesti zaklenjene odvisnosti.

   ```sh
   npm --prefix mcp-server ci
   npm --prefix mcp-server run check
   ```

4. Iz korena repozitorija v istem okolju zaženi Codex. Ko v Codexu označiš delovno mapo kot zaupanja vredno, projektna konfiguracija [`.codex/config.toml`](../.codex/config.toml) doda strežnik `blockboard` in posreduje navedene okoljske spremenljivke. V seznamu `/mcp` preveri tri orodja. Za druge odjemalce `stdio` je ukaz `node mcp-server/server.mjs` iz korena projekta.

| Okoljska spremenljivka | Namen |
| --- | --- |
| `BLOCKBOARD_MCP_EMAIL` | E-naslov namenskega računa. Obvezno. |
| `BLOCKBOARD_MCP_PASSWORD` | Geslo namenskega računa. Obvezno. |
| `BLOCKBOARD_API_URL` | Izvor API-ja. Privzeto `http://localhost:8000`. Zunaj lokalnega računalnika uporabi HTTPS. |
| `BLOCKBOARD_APP_ORIGIN` | Izvor za Sanctum. Privzeto `http://localhost:5173` za lokalni API oziroma izvor API-ja za oddaljeno namestitev. Ujemati se mora z nastavitvijo `SANCTUM_STATEFUL_DOMAINS` backenda. |

## Orodja in vir

| Orodje | Argumenti | Učinek |
| --- | --- | --- |
| `list_buildings` | `{}` | Prebere stavbe in vloge računa prek `GET /api/me`. |
| `list_announcements` | `buildingId` (pozitivno celo število), `unreadOnly` (neobvezen `boolean`) | Prebere vidna obvestila prek `GET /api/buildings/{id}/announcements`. Z `unreadOnly: true` vrne tista z `read_at: null`. |
| `confirm_announcement_read` | `announcementId` (pozitivno celo število) | Prek `POST /api/announcements/{id}/read` potrdi branje za račun MCP in vrne čas. Ponovna potrditev ohrani čas prve. |

Vir `blockboard://models/announcements` opisuje članstva, ciljanje po nadstropju, vidnost in pomen `read_at`. Orodja preverjajo argumente pred klicem. Laravel preveri članstvo in vidnost obvestila.

## Primer z agentom

V lokalni demo stavbi naj bo vsaj eno neprebrano obvestilo za celo stavbo. V Codex vnesi naslednje navodilo in na poziv odobri potrditev branja za namenski račun.

> Uporabi samo BlockBoard MCP. Poišči stavbo namenskega računa, izpiši njena neprebrana obvestila in potrdi branje najnovejšega. Nato ponovno preveri neprebrana obvestila. Povej naslov potrjenega obvestila in čas potrditve. Če ni neprebranih obvestil, preskoči potrditev.

Pričakovani potek je `list_buildings` → `list_announcements(unreadOnly: true)` → `confirm_announcement_read` → `list_announcements(unreadOnly: true)`. Po uspešni potrditvi se ID izbranega obvestila pri zadnjem klicu ne pojavi več.

### Izvedeni prikaz v lokalni demo bazi

Codex je 8. decembra 2026 uspešno izvedel štiri klice.

| Klic | Rezultat |
| --- | --- |
| `list_buildings({})` | Stavba Lipa, ID `1`, vloga `tenant`. |
| `list_announcements({"buildingId":1,"unreadOnly":true})` | »Zapora vode v četrtek«, ID `1`, `read_at: null`. |
| `confirm_announcement_read({"announcementId":1})` | `read_at: "2026-12-08T20:04:53.000000Z"`. |
| `list_announcements({"buildingId":1,"unreadOnly":true})` | `[]`. |
