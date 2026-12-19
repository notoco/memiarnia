# Memiarnia

Lekki czytnik polskich serwisów z memami na Androida: obrazki, filmy i historie tekstowe w jednym miejscu,
bez reklam, ocen i komentarzy. Aplikacja ma około 40 KB, nie ma kont, śledzenia ani własnego serwera:
pobiera strony serwisów bezpośrednio z telefonu, a ulubione trzyma tylko w pamięci telefonu.

*A lightweight, ad-free Android reader for Polish meme sites (and 9GAG). No accounts, no tracking,
no backend: it downloads the sites' pages on the phone and keeps favorites locally.*

<p>
  <img src="docs/panel.jpg" width="260" alt="Panel boczny z listą serwisów">
  <img src="docs/feed-text.jpg" width="260" alt="Lista wpisów tekstowych z Anonimowych">
</p>

## Pobierz

[**memiarnia-1.11.apk**](https://github.com/notoco/memiarnia/raw/master/release/memiarnia-1.11.apk) (Android 11 lub nowszy).
Zmiany w kolejnych wersjach: [CHANGELOG.md](CHANGELOG.md).

## Serwisy

| Serwis | Listy |
|---|---|
| 9GAG | Popularne, Nowe |
| Demotywatory | Główna, Poczekalnia |
| Joe Monster | Obrazki, Filmy, Filmy – poczekalnia |
| Wiocha | Główna, Poczekalnia |
| Mistrzowie | Główna, Poczekalnia |
| Chamsko | Główna, Poczekalnia |
| Jbzd | Główna, Oczekujące |
| Kwejk | Główna, Oczekujące |
| Jeja | Główna, Poczekalnia, Filmy |
| Faktopedia | Główna, Poczekalnia |
| Memy.pl | Główna |
| Paczaizm | Główna |
| Anonimowe | Główna, Poczekalnia (teksty) |
| Piekielni | Główna, Poczekalnia (teksty) |

## Funkcje

- galerie otwierane w aplikacji (Demotywatory, Mistrzowie),
- obrazek na pełnym ekranie po podwójnym dotknięciu, z powiększaniem,
- zapisywanie obrazków i filmów w galerii telefonu (Obrazy/Memiarnia, Filmy/Memiarnia),
- udostępnianie samego pliku obrazka lub filmu,
- ulubione zapisywane tylko w telefonie, z wyszukiwaniem,
- zmiana kolejności i ukrywanie serwisów,
- przewijanie bez końca albo strony,
- odświeżanie przeciągnięciem w dół albo przyciskiem ↻ na górnym pasku,
- lista serwisów i ustawienia w panelu bocznym (☰),
- filmy startują po dotknięciu, wspólny przełącznik dźwięku (po uruchomieniu aplikacji dźwięk jest zawsze wyłączony),
- aplikacja pamięta, gdzie skończyłeś czytać listę, a wpisy już widziane mają przyciemniony nagłówek,
- film można obejrzeć na pełnym ekranie, także po obrocie telefonu,
- górny pasek chowa się przy przewijaniu w dół i wraca przy przewijaniu w górę.

## Instalacja

Pobierz APK (link wyżej) i otwórz go w telefonie; Android poprosi o zgodę na instalację z tego źródła. Albo przez USB:

```bash
adb install -r release/memiarnia-1.11.apk
```

## Budowanie

Potrzebne: JDK 21 i Android SDK (platforma 35, build-tools 35.0.0). Bez Gradle.

```bash
JDK=/ścieżka/do/jdk SDK=/ścieżka/do/sdk ./build.sh
adb install -r build/memiarnia.apk
```

Klucz `debug.keystore` powstaje przy pierwszym budowaniu i nie jest w repozytorium. Zachowaj jego kopię:
aktualizacja podpisana innym kluczem wymaga odinstalowania aplikacji, co kasuje ulubione.
Dlatego APK zbudowanego samodzielnie nie da się zainstalować na wersję z tego repozytorium (i odwrotnie)
bez odinstalowania.

## Struktura

- `assets/app.js` – interfejs i parsery serwisów (`SOURCES`),
- `src/pl/domowe/memiarnia/MainActivity.java` – WebView, pobieranie stron, udostępnianie,
- `src/pl/domowe/memiarnia/ShareProvider.java` – dostęp do udostępnianego pliku.

## Dodawanie serwisu

Każdy serwis to wpis w obiekcie `SOURCES` w `assets/app.js`: lista list (np. główna i poczekalnia) z adresami
kolejnych stron oraz funkcja, która z pobranej strony wyciąga wpisy `{title, link, image}`, `{title, link, video, image}`
albo `{title, link, text}`. Domenę serwisu trzeba też dopisać do `SITES` w `MainActivity.java` – aplikacja pobiera
tylko z tych domen.

Gdy serwis przebuduje stronę, trzeba poprawić jego parser. Zgłoszenia i poprawki mile widziane.

## Uwagi

Treści należą do ich autorów i serwisów. To nieoficjalny projekt do użytku prywatnego, niezwiązany z żadnym
z obsługiwanych serwisów.

## Licencja

Kod aplikacji: MIT, zobacz [LICENSE](LICENSE). Licencja nie obejmuje treści pobieranych z serwisów.
