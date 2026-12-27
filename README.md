# Memiarnia

Lekki czytnik polskich serwisów z memami (oraz 9GAG, Imgflip i Lemmy) na Androida: obrazki, filmy i historie tekstowe w jednym miejscu,
bez reklam, ocen i komentarzy. Aplikacja ma około 40 KB, nie ma kont, śledzenia ani własnego serwera:
pobiera strony serwisów bezpośrednio z telefonu, a ulubione trzyma tylko w pamięci telefonu.

*A lightweight, ad-free Android reader for Polish meme sites (and 9GAG, Imgflip, Lemmy). No accounts, no tracking,
no backend: it downloads the sites' pages on the phone and keeps favorites locally.*

<p>
  <img src="docs/panel.jpg" width="260" alt="Panel boczny z listą serwisów">
  <img src="docs/feed-text.jpg" width="260" alt="Lista wpisów tekstowych z Anonimowych">
</p>

## Pobierz

APK najnowszej wersji: [**memiarnia.apk**](https://github.com/notoco/memiarnia/releases/latest/download/memiarnia.apk), wszystkie wersje: [GitHub Releases](https://github.com/notoco/memiarnia/releases) (Android 11 lub nowszy).
Zmiany w kolejnych wersjach: [CHANGELOG.md](CHANGELOG.md).

Aktualizacje: od wersji 1.20 Memiarnia sama pyta GitHuba o nową wersję i instaluje ją jednym stuknięciem (Android za pierwszym
razem pyta o zgodę na instalowanie). Można też dodać adres `https://github.com/notoco/memiarnia` w aplikacji
[Obtainium](https://github.com/ImranR98/Obtainium).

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
| Imgflip | Popularne, Najlepsze dnia, Najnowsze |
| Lemmy | Gorące, Najlepsze dnia (społeczność lemmyshitpost), Memes |

## Funkcje

- galerie otwierane w aplikacji (Demotywatory, Mistrzowie),
- obrazek na pełnym ekranie po podwójnym dotknięciu, z powiększaniem,
- zapisywanie obrazków i filmów w galerii telefonu (Obrazy/Memiarnia, Filmy/Memiarnia),
- udostępnianie samego pliku obrazka lub filmu,
- ulubione zapisywane tylko w telefonie, z wyszukiwaniem; eksport i import ulubionych i ustawień do pliku,
- zmiana kolejności i ukrywanie serwisów,
- przewijanie bez końca albo strony,
- odświeżanie przeciągnięciem w dół albo przyciskiem ↻ na górnym pasku,
- lista serwisów i ustawienia w panelu bocznym (☰),
- filmy startują po dotknięciu (albo same, jeśli tak ustawisz), wspólny przełącznik dźwięku,
- przy przełączaniu serwisów każda lista pamięta swoje miejsce, a po przełączeniu na inną aplikację i powrocie miejsce zostaje, a od góry listy zaczynają się dopiero po ponownym uruchomieniu; wpisy już widziane mają przyciemniony nagłówek (albo są ukrywane),
- gesty: przesunięcie w prawo otwiera panel, przesunięcie karty w lewo dodaje do ulubionych (do zmiany w ustawieniach:
  udostępnij, zapisz, ukryj wpis); rozsuwanie palcami na wpisie tekstowym powiększa tekst,
- ustawienia: motyw jak w systemie, ciemny, czarny (AMOLED) lub jasny, rozmiar tytułów i tekstu, kompaktowe karty, serwis po starcie,
  rodzaje wpisów (obrazki, filmy, teksty), filtr słów, zapętlanie filmów, oszczędzanie danych komórkowych,
- Mix: najnowsze wpisy z wybranych serwisów na jednej liście, na przemian,
- przytrzymanie wpisu otwiera menu (ulubione, udostępnij plik lub link, zapisz, kopiuj, otwórz w przeglądarce, ukryj),
- serwis, który ostatnio się nie wczytał, ma w panelu czerwoną kropkę,
- nowe wersje z GitHuba instalowane z wnętrza aplikacji, z listą zmian (Ustawienia → O aplikacji),
- film można obejrzeć na pełnym ekranie, także po obrocie telefonu,
- górny pasek chowa się przy przewijaniu w dół i wraca przy przewijaniu w górę.

## Instalacja

Pobierz APK (link wyżej) i otwórz go w telefonie; Android poprosi o zgodę na instalację z tego źródła. Albo przez USB:

```bash
adb install -r memiarnia.apk
```

## Budowanie

Potrzebne: JDK 21 i Android SDK (platforma 35, build-tools 35.0.0). Bez Gradle.

```bash
JDK=/ścieżka/do/jdk SDK=/ścieżka/do/sdk ./build.sh
adb install -r build/memiarnia.apk
```

`UNSIGNED=1 ./build.sh` tworzy niepodpisany `build/memiarnia-unsigned.apk` (tak buduje F-Droid).
Opisy i zrzuty dla sklepów są w `fastlane/metadata/android/`.

Oficjalne APK są podpisane kluczem wydań, którego nie ma w repozytorium. Bez niego `build.sh` tworzy lokalny
`debug.keystore`, więc APK zbudowanego samodzielnie nie da się zainstalować na wersję z tego repozytorium (i odwrotnie)
bez odinstalowania. Przed odinstalowaniem wyeksportuj ulubione (Ustawienia → Eksportuj).

Odcisk SHA-256 certyfikatu oficjalnych wydań (od 1.12):
`20:CF:02:D7:E2:CF:91:B7:E1:E4:32:8B:C7:3E:72:6D:E1:C5:AA:63:76:00:32:F7:E4:E5:D9:F9:06:FC:3B:A3`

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

## Źródła i linki

Ta sama lista jest w aplikacji: Ustawienia → O aplikacji → Źródła i linki.

- [9GAG](https://9gag.com/) – memy z całego świata
- [Demotywatory](https://demotywatory.pl/) – plakaty z podpisem
- [Joe Monster](https://joemonster.org/) – obrazki i filmy
- [Wiocha](https://wiocha.pl/) – memy
- [Mistrzowie](https://mistrzowie.org/) – obrazki z podpisem
- [Chamsko](https://chamsko.pl/) – śmieszne obrazki
- [Jbzd](https://jbzd.com.pl/) – memy
- [Kwejk](https://kwejk.pl/) – memy
- [Jeja](https://memy.jeja.pl/) – memy i filmy
- [Faktopedia](https://faktopedia.pl/) – ciekawostki
- [Memy.pl](https://memy.pl/) – memy
- [Paczaizm](https://paczaizm.pl/) – memy
- [Anonimowe](https://anonimowe.pl/) – historie tekstowe
- [Piekielni](https://piekielni.pl/) – historie tekstowe
- [Imgflip](https://imgflip.com/) – memy po angielsku
- [Lemmy](https://lemmy.world/) – memy z otwartej sieci (lemmy.world)
- [Tabler Icons](https://tabler.io/icons) – ikony (licencja mit)
- [GitHub](https://github.com/notoco/memiarnia) – kod źródłowy, wydania i sprawdzanie aktualizacji

## Licencja

Kod aplikacji: MIT, zobacz [LICENSE](LICENSE). Licencja nie obejmuje treści pobieranych z serwisów.
Ikony: [Tabler Icons](https://tabler.io/icons), MIT, © Paweł Kuna, zobacz [assets/icons/LICENSE](assets/icons/LICENSE).
