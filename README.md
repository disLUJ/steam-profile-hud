# Steam Profile HUD – Local Edition 1.2.0

Lokalne rozszerzenie Chrome/Edge dla profili Steam. Wyświetla SteamID64 właściciela profilu oraz statystyki FACEIT CS2: level, ELO, łączną liczbę meczów (jeśli FACEIT zwraca ją w statystykach lifetime), liczbę meczów z ostatnich 14 dni, K/D i win rate.

## Kolory FACEIT Level
- Level 1–5: zielony (`#22C55E`).
- Level 6–8: pomarańczowy (`#F59E0B`).
- Level 9–10: czerwony (`#EF4444`).
- Dla braku lub nieprawidłowego poziomu nie jest przypisywany kolor.

## Konfiguracja FACEIT API
1. Utwórz osobisty klucz w [FACEIT Developers](https://developers.faceit.com/).
2. Otwórz `chrome://extensions` i kliknij „Szczegóły” przy rozszerzeniu.
3. Wybierz „Opcje rozszerzenia” i wklej klucz FACEIT API.
4. Odśwież profil Steam.

Klucz jest przechowywany w `chrome.storage.local` i wykorzystywany przez service workera. Zapytania idą bezpośrednio do `https://open.faceit.com/data/v4`; nie ma serwera pośredniczącego. API key nie jest umieszczany w kodzie strony.

## Prywatność i uprawnienia
- Content script działa wyłącznie na `steamcommunity.com/id/*` i `steamcommunity.com/profiles/*`.
- `storage` służy wyłącznie do lokalnego przechowywania klucza API.
- Host permission ogranicza zapytania do `https://open.faceit.com/*`.
- SteamID oglądanego profilu jest używany do dopasowania konta FACEIT.
- Brak analityki, telemetrii, cookies i zewnętrznych serwerów pośredniczących.

## Dane i ograniczenia
- Poziom i ELO pochodzą z `player.games.cs2` w odpowiedzi FACEIT.
- Statystyki lifetime pochodzą z `/players/{player_id}/stats/cs2`.
- Mecze z ostatnich 14 dni są liczone z historii `/players/{player_id}/history` z filtrem czasu.
- Łączna liczba meczów jest wyświetlana, jeśli FACEIT udostępnia pole `Matches` (lub jego wariant) w statystykach lifetime; w przeciwnym razie pojawi się „—”, bez zgadywania.
- FACEIT może ograniczać zapytania, zmieniać pola API lub nie mieć powiązanego konta dla danego SteamID.

## Instalacja
1. Rozpakuj ZIP.
2. Otwórz `chrome://extensions` lub `edge://extensions`.
3. Włącz tryb dewelopera.
4. Kliknij „Załaduj rozpakowane” i wybierz folder `steam-profile-hud-local`.
5. Skonfiguruj klucz w „Opcje rozszerzenia”.
6. Odśwież profil Steam.
