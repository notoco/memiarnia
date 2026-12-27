# Zmiany

## 1.26 (2026-12-27)
- w galerii zapisz i udostępnij są w pasku pod obrazkiem, jak na liście;
- w wyglądzie komiksowym skośne krawędzie kadrów nie ucinają już obrazków ani podpisów w galerii.

## 1.25 (2026-12-27)
- po przełączeniu na inną aplikację i powrocie lista zostaje tam, gdzie była; od góry zaczyna się dopiero po ponownym uruchomieniu.

## 1.24 (2026-12-27)
- „Komiks nocą”: tło strony prawdziwie czarne (AMOLED), kadry i dymki bez zmian.

## 1.23 (2026-12-27)
- aktualizacja z wnętrza aplikacji zawsze pyta Androida o zgodę (bez cichych aktualizacji), a plik jest podpisany schematem v2, jak inne aplikacje autora:
  Google Play Protect blokował Memiarnię jako „szkodliwą”.

## 1.22 (2026-12-27)
- w Ustawieniach → O aplikacji kafelek „Udostępnij aplikację”: wysyła link, który od razu pobiera plik APK z najnowszą wersją.

## 1.21 (2026-12-27)
- w Ustawieniach → O aplikacji chip „Źródła i linki”: serwisy, z których pochodzą wpisy, ikony i GitHub, każdy z linkiem.

## 1.20 (2026-12-27)
- aktualizacje z wnętrza aplikacji, jak w Tuneporcie: raz na dobę pyta GitHuba o nową wersję, jedno stuknięcie
  ją pobiera i instaluje; w Ustawieniach → O aplikacji „Co nowego i aktualizacja” pokazuje zmiany w kolejnych wersjach.
- nowy wygląd „Komiks nocą”: komiks w ciemniejszych, grafitowych kolorach (Ustawienia → Wygląd).

## 1.19 (2026-12-27)
- serwisy układa się przeciąganiem za trzy kreski i ukrywa krzyżykiem, prosto w panelu bocznym (przytrzymaj serwis)
  i tak samo w Ustawieniach → Serwisy i kolejność; ukryte wracają plusem.
- dla żartu wygląd „Jak w komiksie” (Ustawienia → Wygląd, w miejsce motywu): wpisy jako skośne kadry na rastrze kropek, tytuły w dymkach,
  a dodanie do ulubionych robi BUM!
- Mix zbiera najlepiej ocenione wpisy z ostatniej doby z zaznaczonych serwisów; każdy wpis oceniany na tle swojego serwisu.

## 1.18 (2026-12-24)
- tytuł wpisu ma całą szerokość i nie jest ucinany; zapisz, udostępnij i ulubione są pod wpisem;
- wpisy na liście bardziej się wyróżniają: obwódka i większy odstęp między nimi.

## 1.17 (2026-12-24)
- nowy wygląd, wspólny z innymi aplikacjami autora (DESIGN.md): prawdziwa czerń w ciemnym motywie, wpisy jako osobne
  kafelki, górny pasek w kolorze tła, menu i wybory w arkuszu od dołu, powiadomienia w kolorach odwróconych;
- 18 kolorów akcentu do wyboru (domyślnie zielony);
- jedna „Wielkość tekstu” całej aplikacji (Mała, Zwykła, Duża, Bardzo duża); rozmiar tekstu wpisów zostaje osobno;
- motywy: Jak w telefonie (nowa wartość domyślna), Jasny, Ciemny; dotychczasowy „czarny” to teraz ciemny;
- ustawienia na jednym ekranie, bez zwijanych sekcji i list rozwijanych; zębatka ustawień w górnym pasku, skrajna
  z prawej, a nie na dole panelu serwisów;
- czyszczenie historii obejrzanych najpierw pyta; błąd wczytywania ma przycisk „Spróbuj ponownie”.

## 1.16 (2026-12-24)
- obrazki w listach i galeriach powiększa się dwoma palcami: rozsunięcie od razu otwiera obrazek na pełnym ekranie
  i powiększa go za palcami, a zsunięcie palców do pełnego widoku zamyka go i wraca do listy (można wyłączyć
  w Ustawieniach → Gesty).
- nowe ikony z zestawu Tabler Icons (licencja MIT) w całej aplikacji, także w menu przytrzymania wpisu.

## 1.15 (2026-12-21)
- Mix: nowa lista na górze panelu, z najnowszymi wpisami z wybranych serwisów na przemian (z nazwą serwisu
  przy każdym wpisie); serwisy wybierasz w Ustawieniach → Mix,
- przytrzymanie wpisu otwiera menu: ulubione, udostępnij plik albo link, zapisz, kopiuj link lub tekst,
  otwórz w przeglądarce, ukryj wpis,
- motyw „jak w systemie” (podąża za trybem ciemnym Androida); paski systemowe mają kolor motywu, w jasnym
  motywie z ciemnymi ikonami,
- serwis, którego ostatnie wczytanie się nie udało, ma w panelu czerwoną kropkę,
- aplikacja raz w tygodniu sama sprawdza, czy na GitHubie jest nowa wersja, i pokazuje pasek z linkiem
  (można wyłączyć w Ustawieniach → O aplikacji),
- po zamknięciu aplikacji albo powrocie do niej po zminimalizowaniu listy zaczynają się od góry i są wczytywane
  na świeżo; przy przełączaniu serwisów w aplikacji każda lista nadal pamięta swoje miejsce (wyjście przez
  udostępnianie, link w przeglądarce albo wybór pliku do importu też zostawia miejsce bez zmian).
- panel z serwisami otwiera przesunięcie w prawo zaczęte w lewej połowie ekranu, także od samej krawędzi
  (na środku jej wysokości systemowy gest „wstecz” jest tam wyłączony); wystarczy krótszy ruch.

## 1.14 (2026-12-20)
- nowe serwisy ze świata: Imgflip (Popularne, Najlepsze dnia, Najnowsze) i Lemmy (Gorące i Najlepsze dnia ze
  społeczności lemmyshitpost, Memes),
- gesty: przesunięcie w prawo otwiera panel z serwisami, przesunięcie karty w lewo dodaje ją do ulubionych
  (albo usuwa); w ustawieniach każdy kierunek można zmienić na ulubione, udostępnianie, zapis w galerii albo nic;
  przesunięcie panelu w lewo go zamyka; dotknięcie nazwy serwisu w pasku przewija do góry;
  rozsuwanie palcami na wpisie tekstowym (Anonimowe, Piekielni) powiększa sam tekst wpisów (tytuły zostają), który zawija się na nowo,
- nowe ustawienia w zwijanych sekcjach: motyw (ciemny, czarny AMOLED, jasny), osobno rozmiar tytułów i tekstu wpisów, kompaktowe karty,
  serwis otwierany po starcie, co robić z obejrzanymi wpisami (przyciemnić, ukryć, nic) i czyszczenie ich historii,
  automatyczne odtwarzanie i zapętlanie filmów, pamiętanie dźwięku, oszczędzanie danych komórkowych
  (filmy tylko po dotknięciu), wybór rodzajów wpisów (obrazki, filmy, teksty), filtr słów, gesty,
- gest „ukryj wpis na zawsze” do wyboru dla przesunięcia; ukryte wpisy można przywrócić w ustawieniach,
- nowa ikona: śmiejąca się buźka, której oczy układają się w „M”,
- „O aplikacji” z numerem wersji i sprawdzaniem, czy na GitHubie jest nowsza,
- kopia w pliku obejmuje też nowe ustawienia,
- „wstecz” w Ulubionych i Ustawieniach wraca do serwisu, zamiast zamykać aplikację.

## 1.13 (2026-12-19)
- powtarzalna kompilacja: z tego samego kodu powstaje zawsze ten sam APK (przygotowanie do F-Droid),
- ikona i opisy aplikacji dla sklepów (fastlane).

## 1.12 (2026-12-19)
- eksport ulubionych i ustawień do pliku w Pobranych oraz import z pliku (Ustawienia),
- APK podpisany nowym, stałym kluczem wydań. Wersji 1.11 i starszych nie da się zaktualizować do 1.12:
  trzeba je odinstalować (ulubione z nich przepadają, bo nie miały eksportu). Od 1.12 aktualizacje działają normalnie.

## 1.11 (2026-12-19)
- podwójne dotknięcie obrazka otwiera go na pełnym ekranie: powiększanie szczypaniem lub podwójnym dotknięciem, przesuwanie palcem,
- zapisywanie obrazków i filmów w galerii telefonu (Obrazy/Memiarnia, Filmy/Memiarnia), także z galerii i pełnego ekranu.

## 1.10 (2026-12-19)
- serwisy tekstowe: Anonimowe i Piekielni (główna, poczekalnia), cały tekst wpisu na karcie,
- lista serwisów w panelu bocznym (przycisk ☰), na dole panelu ustawienia,
- przycisk odświeżania na górnym pasku obok ulubionych,
- w obejrzanych wpisach przyciemniony jest tylko nagłówek.

## 1.9 (2026-12-19)
- przycisk odświeżania (↻) na pasku list: wczytuje listę od nowa i wraca na górę; pasek list mają teraz też serwisy z jedną listą.

## 1.8 (2026-12-18)
- nowe serwisy: Faktopedia (główna, poczekalnia), Memy.pl i Paczaizm,
- strona nie przesuwa się już na boki (długie słowa i linki są łamane).

## 1.7 (2026-12-17)
- szukanie w ulubionych (bez względu na wielkość liter i polskie znaki),
- pamiętanie miejsca na liście: po ponownym uruchomieniu aplikacja wraca do wpisu, na którym skończyłeś,
- wpisy, które już były na ekranie, są przyciemnione przy kolejnym wczytaniu listy,
- pełny ekran filmu własnym przyciemnionym przyciskiem; działa po obrocie telefonu, „wstecz” wraca na to samo miejsce.

## 1.6 (2026-12-17)
- nowy górny pasek: serwisy jako chipsy, ikony ulubionych i ustawień, przełącznik list; chowa się przy przewijaniu w dół,
- wyraźniej oddzielone karty wpisów,
- prosta ikona dźwięku (głośnik z falami albo z krzyżykiem),
- dźwięk zawsze wyłączony po uruchomieniu aplikacji,
- przezroczysty dolny pasek systemowy.

## 1.5 (2026-12-16)
- udostępnianie obrazków i filmów (WebP wysyłany jako JPEG).

## 1.4 (2026-12-16)
- pierwsza wersja w repozytorium: dziewięć serwisów, poczekalnie, galerie, ulubione, ustawienia.
