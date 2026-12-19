# Memiarnia

Prywatny czytnik serwisów z memami na Androida: obrazki, filmy i historie tekstowe, bez reklam i ocen.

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

Android 11 lub nowszy. Pobierz APK z katalogu `release/` i zainstaluj, albo:

```bash
adb install -r release/memiarnia-1.10.apk
```

## Budowanie

Potrzebne: JDK 21 i Android SDK (platforma 35, build-tools 35.0.0). Bez Gradle.

```bash
JDK=/ścieżka/do/jdk SDK=/ścieżka/do/sdk ./build.sh
adb install -r build/memiarnia.apk
```

Klucz `debug.keystore` powstaje przy pierwszym budowaniu i nie jest w repozytorium. Zachowaj jego kopię:
aktualizacja podpisana innym kluczem wymaga odinstalowania aplikacji, co kasuje ulubione.

## Struktura

- `assets/app.js` – interfejs i parsery serwisów (`SOURCES`),
- `src/pl/domowe/memiarnia/MainActivity.java` – WebView, pobieranie stron, udostępnianie,
- `src/pl/domowe/memiarnia/ShareProvider.java` – dostęp do udostępnianego pliku.

Gdy serwis przebuduje stronę, trzeba poprawić jego parser.

Treści należą do ich autorów i serwisów. Aplikacja jest do użytku prywatnego.

## Licencja

Kod aplikacji: MIT, zobacz [LICENSE](LICENSE). Licencja nie obejmuje treści pobieranych z serwisów.
