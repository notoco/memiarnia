# Wspólny wygląd i ustawienia aplikacji (BrickID, Przepiśnik, Memiarnia)

Wersja 2.2 (2026-12-26). Ten sam plik leży w repo każdej aplikacji jako `DESIGN.md` i zastępuje wersje wcześniejsze.
Zmiana od 2.1: listy do układania przeciąga się za trzy kreski i ukrywa krzyżykiem (rozdział 6), zamiast pól wyboru i strzałek.

Aplikacje mają wyglądać, jakby wyszły z jednej fabryki: te same kolory, kształty, ikony, wielkości tekstu
i **ten sam ekran ustawień**. Kod może być różny (BrickID to Kotlin/Compose, Przepiśnik i Memiarnia to WebView),
wartości i układ – nie. Wzorem jest Przepiśnik.

**Spójność jest ważniejsza niż przyzwyczajenia jednej aplikacji czy domyślny wygląd Material.** Gdy czegoś tu nie ma,
zrób to tak, jak robi Przepiśnik, i dopisz zasadę do tego pliku. Wyjątki są tylko te, które plik wymienia z nazwy.

**Jak używać, pracując nad jedną aplikacją:** przeczytaj całość, wykonaj punkty dla tej aplikacji z rozdziału 8,
potem trzymaj się pliku przy każdej zmianie wyglądu. Zmieniasz wygląd i układ, nie działanie: żadna opcja
nie może zniknąć ani stracić zapisanej wartości. Wartości wspólnych nie zmieniaj w jednym repo – tylko
w tym pliku, we wszystkich naraz.

## 1. Kolory stałe

Nie zależą od wybranego akcentu.

| Rola | CSS | Compose | Jasny | Ciemny |
|---|---|---|---|---|
| tło | `--ground` | `background` | `#F2F6F0` | `#000000` |
| kafelek | `--card` | `surface` | `#FFFFFF` | `#121A14` |
| tekst główny | `--ink` | `onSurface`, `onBackground` | `#18211B` | `#E9EFE8` |
| tekst drugorzędny | `--soft` | `onSurfaceVariant` | `#58655C` | `#9EADA1` |
| linia | `--line` | `outline`, `outlineVariant` | `#E1E8DF` | `#29332B` |
| tło porady / pola na kafelku | `--tip` | `surfaceVariant` | `#EBEEE4` | `#1B241D` |
| uwaga | `--care` | – | `#A35400` | `#F2B661` |
| błąd, usuwanie | `--danger` | `error` | `#B3261E` | `#FFB4AB` |

- Ciemny motyw ma prawdziwą czerń (AMOLED). Nie ma osobnego motywu „czarny”.
- Błąd i usuwanie zawsze mają ikonę lub słowo, nie sam kolor – akcent też może być czerwony.
- Na zdjęciach, filmach i podglądzie aparatu napisy i ikony są białe na półprzezroczystej czerni, w obu motywach.

## 2. Kolor akcentu (do wyboru)

Użytkownik wybiera jeden z osiemnastu. Domyślny: `green`. Zapisywany jest **klucz**, nie kolor.
Nieznany klucz (np. z kopii zapasowej) oznacza `green`.

| Klucz | Nazwa PL / EN | Jasny: akcent | delikatny | na akcencie | Ciemny: akcent | delikatny | na akcencie |
|---|---|---|---|---|---|---|---|
| `green` | Zielony / Green | `#2F7040` | `#D8ECD6` | `#FFFFFF` | `#A4DC9F` | `#24402C` | `#10240F` |
| `emerald` | Szmaragdowy / Emerald | `#00743C` | `#C6EFD0` | `#FFFFFF` | `#00FC89` | `#044A25` | `#011C0A` |
| `teal` | Morski / Teal | `#037266` | `#B7F1E6` | `#FFFFFF` | `#07FAE1` | `#014840` | `#001B17` |
| `cyan` | Turkusowy / Cyan | `#02707E` | `#B5EFF9` | `#FFFFFF` | `#0FE3FE` | `#01464F` | `#001A1E` |
| `azure` | Błękitny / Azure | `#056B9F` | `#CAE8FE` | `#FFFFFF` | `#29B2FF` | `#014263` | `#001829` |
| `blue` | Niebieski / Blue | `#0056EF` | `#D5E4FE` | `#FFFFFF` | `#77A6FE` | `#223B6C` | `#09152C` |
| `indigo` | Indygo / Indigo | `#520BFF` | `#DDE1FE` | `#FFFFFF` | `#959DFE` | `#34366B` | `#12132C` |
| `violet` | Fioletowy / Violet | `#8500FD` | `#E5DDFF` | `#FFFFFF` | `#B393FE` | `#423166` | `#18102A` |
| `purple` | Purpurowy / Purple | `#A303D6` | `#F1D8FF` | `#FFFFFF` | `#D680FF` | `#4E2D5E` | `#1E0E26` |
| `magenta` | Fuksja / Magenta | `#B300A4` | `#FCD5F4` | `#FFFFFF` | `#FF69EB` | `#582951` | `#230C20` |
| `pink` | Różowy / Pink | `#C10174` | `#FED6E5` | `#FFFFFF` | `#FF73B3` | `#602640` | `#270B18` |
| `crimson` | Malinowy / Crimson | `#C7054A` | `#FFD8DB` | `#FFFFFF` | `#FF778D` | `#632530` | `#280B10` |
| `red` | Czerwony / Red | `#CB0015` | `#FED9D4` | `#FFFFFF` | `#FF7C70` | `#642722` | `#290B09` |
| `orange` | Pomarańczowy / Orange | `#A64701` | `#FEDAC9` | `#FFFFFF` | `#FF8139` | `#622B0A` | `#280D02` |
| `amber` | Bursztynowy / Amber | `#8C5A03` | `#FCDDB8` | `#FFFFFF` | `#FEA702` | `#553502` | `#221200` |
| `yellow` | Żółty / Yellow | `#716400` | `#ECE5B7` | `#FFFFFF` | `#F6DA00` | `#463D01` | `#1B1600` |
| `lime` | Limonkowy / Lime | `#4F7002` | `#D8EBC0` | `#FFFFFF` | `#B0F302` | `#304503` | `#101A01` |
| `graphite` | Grafitowy / Graphite | `#4A4F55` | `#DFE2E6` | `#FFFFFF` | `#D3D8DE` | `#3A3F45` | `#15181B` |

Role: akcent = `--accent` / `primary`; delikatny = `--accent-soft` / `primaryContainer`;
na akcencie = `--on-accent` / `onPrimary`. Każda para ma kontrast co najmniej 4,5:1, więc nie dobieraj odcieni ręcznie.

**Akcent dostają:** przyciski główne, zaznaczone chipy i zakładki, zaznaczone pola wyboru, włączona gwiazdka i zakładka,
odnośniki, ikony funkcji na kafelkach, paski postępu, plakietki z liczbą, obwódka fokusu.

**Akcentu nie dostają:** tło, kafelki, zwykły tekst, nagłówki sekcji, linie, ikony w górnym pasku, błędy,
elementy na zdjęciach, ikona aplikacji.

Zmiana działa od razu, bez restartu. W kodzie ekranów nie ma żadnych kolorów wpisanych na stałe – tylko role.

## 3. Tekst

Krój: systemowy (`system-ui, sans-serif`; w Compose `FontFamily.Default`). Żadnych innych krojów i wersalików.

| Do czego | rem / sp | Grubość | Interlinia | Compose |
|---|---|---|---|---|
| tytuł ekranu | 1.75 / 28 | 700 | 1.25 | `headlineMedium` |
| tytuł arkusza, okna | 1.25 / 20 | 600 | 1.25 | `titleLarge` |
| nagłówek sekcji | 1.15 / 18 | 600 | 1.25 | `titleMedium` |
| tekst, nazwa na kafelku, pozycja ustawień | 1 / 16 | 400 | 1.5 | `bodyLarge` |
| przycisk | 1 / 16 | 500 | 1.5 | `labelLarge` |
| chip | 0.94 / 15 | 400, zaznaczony 500 | 1.5 | `labelMedium` |
| opis, dopisek | 0.875 / 14 | 400, kolor drugorzędny | 1.5 | `bodySmall` |

„Wielkość tekstu” z ustawień to mnożnik całej tabeli: **0.9, 1, 1.15, 1.3** (domyślnie 1), ponad to, co ustawiono w Androidzie.
W CSS wielkości tekstu podawaj w `rem`, nigdy w `px`; w Compose w `sp`.

## 4. Kształty i odstępy

1 rem = 16 dp.

- Promienie: kafelek 20 dp; arkusz, okno i dolny pasek 28 dp; chip i pole tekstowe 14 dp; przycisk główny – pigułka.
- Margines ekranu 16 dp. Odstęp między kafelkami 8 dp, między chipami 7 dp.
- Nagłówek sekcji: 28 dp nad, 8 dp pod.
- Wnętrze kafelka: 16 dp z boków, 10–13 dp z góry i dołu. Wszystko, co się naciska, ma co najmniej 48 dp wysokości
  (chipy 38 dp, z odstępem).
- Bez cieni i ramek na kafelkach. Cień mają tylko elementy pływające: dolny pasek i powiadomienie.
- Wyjątki Memiarni (tylko w jej kopii pliku): wpis na liście ma obwódkę 1 dp w kolorze linii i 16 dp odstępu od następnego,
  bo między dużymi obrazkami same kafelki ginęły; ikony wpisu leżą pod nim, tytuł ma całą szerokość.
  Kompaktowe karty: bez odstępów i zaokrągleń, tylko linia pod wpisem.

## 5. Elementy

- **Ikony:** tylko Tabler Icons, konturowe. 24 dp w paskach, 20 dp w chipach. Włączony stan pokazuje kolor akcentu, nie inny kształt.
- **Górny pasek:** w kolorze tła, bez cienia i linii. Podekran: strzałka wstecz, za nią tytuł do lewej.
- **Listy:** każda pozycja to osobny kafelek, bez linii między wierszami. Gdy ikony akcji zabierają miejsce nazwie, schodzą pod nią.
- **Dolny pasek** (jeśli aplikacja go ma): pływająca pigułka, odsunięta od krawędzi; zaznaczona zakładka na tle delikatnym, w kolorze akcentu.
- **Przycisk główny:** wypełniony akcentem, 48 dp. **Drugorzędny:** tło delikatne, tekst akcentem. Nie używaj przycisków z obwódką.
- **Chip:** tło kafelka; zaznaczony – tło delikatne, tekst akcentem.
- **Pole wyboru:** kwadrat 22 dp o promieniu 6 dp, po lewej stronie napisu; zaznaczony – akcent z „ptaszkiem” w kolorze „na akcencie”.
- **Arkusz od dołu:** wybór z listy i menu pozycji. Pozycje to kafelki, bieżąca na tle delikatnym. Android „wstecz” zamyka arkusz.
- **Powiadomienie:** pigułka na dole, kolory odwrócone (tło = tekst główny). W Compose Snackbar, nie systemowy Toast.
- **Ekran główny:** tytuł do lewej, ikony po prawej; **zębatka ustawień zawsze skrajna z prawej**, w każdej aplikacji.
- **Pusta lista:** ikona 56 dp w kolorze akcentu, pod nią jedno zdanie, wyśrodkowane.
- **Wczytywanie:** kółko 32 dp w kolorze akcentu. **Błąd:** jedno zdanie, co się nie udało, i przycisk „Spróbuj ponownie”.
- **Potwierdzenie:** arkusz od dołu z pytaniem i jednym przyciskiem głównym, nie okienko na środku.
- **Wyszukiwanie i pola tekstowe:** tło kafelka, bez ramki, promień 14 dp, ikona po lewej.
- **Ruch:** arkusz wsuwa się w 250 ms, naciśnięty przycisk lekko maleje; nic, gdy Android ma wyłączone animacje.

## 6. Ustawienia – układ

Jeden przewijany ekran „Ustawienia”: strzałka wstecz i tytuł 28 sp, pod nimi sekcje. Sekcja to nagłówek i jej kafelki leżące
wprost na tle. Bez linii rozdzielających, bez zwijanych sekcji i bez jednej wspólnej karty na sekcję.

### Kolejność

| # | Sekcja | Zawartość |
|---|---|---|
| 1 | **Wygląd** | 3 chipy z samą ikoną: Jak w telefonie (`device-mobile`), Jasny (`sun`), Ciemny (`moon`) |
| 2 | **Kolor akcentu** | 18 kół, 6 w rzędzie, w kolejności z rozdziału 2 |
| 3 | **Wielkość tekstu** | 4 chipy z literą „A” coraz większą: Mała, Zwykła, Duża, Bardzo duża |
| 4 | **Język** | tylko w aplikacji z więcej niż jednym językiem; chipy: Jak w telefonie, Polski, English |
| 5… | sekcje własne aplikacji | od najczęściej używanych |
| przedostatnia | **Kopia zapasowa** | zdanie, co jest w kopii i gdzie trafia; chipy Zapisz (`download`) i Wczytaj (`upload`) |
| ostatnia | **O aplikacji** | nazwa i wersja, jedno zdanie o źródłach, ewentualnie aktualizacje i odnośniki |

Sekcje 1–3 oraz dwie ostatnie są w każdej aplikacji, z tymi samymi nazwami, ikonami i w tej samej kolejności.

**Napisy wspólnych sekcji są dosłowne** (PL / EN): Ustawienia / Settings; Wygląd / Appearance; Jak w telefonie / Same as phone;
Jasny / Light; Ciemny / Dark; Kolor akcentu / Accent colour; Wielkość tekstu / Text size; Mała / Small; Zwykła / Normal; Duża / Large;
Bardzo duża / Extra large; Język / Language; Kopia zapasowa / Backup; Zapisz / Save; Wczytaj / Restore; O aplikacji / About.

Chipy z samą ikoną lub literą mają nazwę dla czytnika ekranu.

### Czym ustawia się wartość

| Co | Jak |
|---|---|
| włącz / wyłącz | osobny kafelek: pole wyboru po lewej, napis po prawej; naciska się cały kafelek |
| 2–4 krótkie możliwości | rząd chipów |
| więcej możliwości albo długie nazwy | kafelek: nazwa, pod nią obecna wartość, po prawej `chevron-right`; otwiera arkusz |
| lista do włączania lub układania (serwisy, źródła) | jeden kafelek, np. „Serwisy – 14 z 16”, otwiera listę w arkuszu: po lewej trzy kreski (Tabler `menu-2`) do przeciągnięcia na właściwe miejsce, nazwa, po prawej krzyżyk (`x`), który ukrywa; ukryte czekają niżej pod „Ukryte” z plusem (`plus`). Gdzie ta lista jest też poza ustawieniami (np. panel boczny), przytrzymanie pozycji otwiera tam ten sam edytor z przyciskiem „Gotowe” |
| tekst | pole tekstowe pod zdaniem wyjaśnienia |
| działanie | chip z ikoną i nazwą; kasowanie najpierw pyta w arkuszu |

- Nie używaj przełączników (Switch), kółek (RadioButton), list rozwijanych (`select`, DropdownMenu) ani suwaków.
- Najwyżej 6 kafelków w sekcji. Więcej: podziel sekcję albo schowaj listę za kafelkiem.
- Opis pozycji tylko wtedy, gdy nazwa nie wystarcza: ten sam kafelek, druga linia, 14 sp, kolor drugorzędny.
- Nazwy krótkie, mówią, co się dzieje, gdy pole jest zaznaczone: „Zapętlaj filmy”.
- Każda zmiana zapisuje się i działa od razu; nie ma przycisku „Zapisz ustawienia”. Miejsce przewinięcia zostaje.

### Wybór akcentu

Koło 38 dp w polu dotyku co najmniej 48 dp, wypełnione akcentem **dla obecnego motywu** (jasnego lub ciemnego).
Wybrane ma ptaszek w kolorze „na akcencie” i obwódkę 2 dp odsuniętą o 3 dp. Nazwa koloru jest dla czytnika ekranu.

### Zapis

Akcent i wielkość tekstu zapisuj tam, gdzie inne ustawienia, i dołącz do kopii zapasowej. Stare kopie bez tych pól muszą się nadal wczytywać.

## 7. Kod wspólny

### 7a. WebView (Przepiśnik, Memiarnia)

W `index.html`: `<html lang="pl" data-theme="light" data-accent="green">`. Początek `app.css`:

```css
:root {
    --ground: #f2f6f0; --card: #ffffff; --ink: #18211b; --soft: #58655c; --line: #e1e8df; --bar: #ffffffd9;
    --tip: #ebeee4; --care: #a35400; --danger: #b3261e;
    --text-scale: 1;
    color-scheme: light;
}
:root[data-theme=dark] {
    --ground: #000000; --card: #121a14; --ink: #e9efe8; --soft: #9eada1; --line: #29332b; --bar: #121a14d9;
    --tip: #1b241d; --care: #f2b661; --danger: #ffb4ab;
    color-scheme: dark;
}
/* Accents: set on <html> for the whole app, and on each swatch for its own colour. */
[data-accent] { --accent: #2f7040; --accent-soft: #d8ecd6; --on-accent: #ffffff; }
[data-accent=emerald] { --accent: #00743c; --accent-soft: #c6efd0; }
[data-accent=teal] { --accent: #037266; --accent-soft: #b7f1e6; }
[data-accent=cyan] { --accent: #02707e; --accent-soft: #b5eff9; }
[data-accent=azure] { --accent: #056b9f; --accent-soft: #cae8fe; }
[data-accent=blue] { --accent: #0056ef; --accent-soft: #d5e4fe; }
[data-accent=indigo] { --accent: #520bff; --accent-soft: #dde1fe; }
[data-accent=violet] { --accent: #8500fd; --accent-soft: #e5ddff; }
[data-accent=purple] { --accent: #a303d6; --accent-soft: #f1d8ff; }
[data-accent=magenta] { --accent: #b300a4; --accent-soft: #fcd5f4; }
[data-accent=pink] { --accent: #c10174; --accent-soft: #fed6e5; }
[data-accent=crimson] { --accent: #c7054a; --accent-soft: #ffd8db; }
[data-accent=red] { --accent: #cb0015; --accent-soft: #fed9d4; }
[data-accent=orange] { --accent: #a64701; --accent-soft: #fedac9; }
[data-accent=amber] { --accent: #8c5a03; --accent-soft: #fcddb8; }
[data-accent=yellow] { --accent: #716400; --accent-soft: #ece5b7; }
[data-accent=lime] { --accent: #4f7002; --accent-soft: #d8ebc0; }
[data-accent=graphite] { --accent: #4a4f55; --accent-soft: #dfe2e6; }
[data-theme=dark]:is([data-accent]), [data-theme=dark] [data-accent] { --accent: #a4dc9f; --accent-soft: #24402c; --on-accent: #10240f; }
[data-theme=dark]:is([data-accent=emerald]), [data-theme=dark] [data-accent=emerald] { --accent: #00fc89; --accent-soft: #044a25; --on-accent: #011c0a; }
[data-theme=dark]:is([data-accent=teal]), [data-theme=dark] [data-accent=teal] { --accent: #07fae1; --accent-soft: #014840; --on-accent: #001b17; }
[data-theme=dark]:is([data-accent=cyan]), [data-theme=dark] [data-accent=cyan] { --accent: #0fe3fe; --accent-soft: #01464f; --on-accent: #001a1e; }
[data-theme=dark]:is([data-accent=azure]), [data-theme=dark] [data-accent=azure] { --accent: #29b2ff; --accent-soft: #014263; --on-accent: #001829; }
[data-theme=dark]:is([data-accent=blue]), [data-theme=dark] [data-accent=blue] { --accent: #77a6fe; --accent-soft: #223b6c; --on-accent: #09152c; }
[data-theme=dark]:is([data-accent=indigo]), [data-theme=dark] [data-accent=indigo] { --accent: #959dfe; --accent-soft: #34366b; --on-accent: #12132c; }
[data-theme=dark]:is([data-accent=violet]), [data-theme=dark] [data-accent=violet] { --accent: #b393fe; --accent-soft: #423166; --on-accent: #18102a; }
[data-theme=dark]:is([data-accent=purple]), [data-theme=dark] [data-accent=purple] { --accent: #d680ff; --accent-soft: #4e2d5e; --on-accent: #1e0e26; }
[data-theme=dark]:is([data-accent=magenta]), [data-theme=dark] [data-accent=magenta] { --accent: #ff69eb; --accent-soft: #582951; --on-accent: #230c20; }
[data-theme=dark]:is([data-accent=pink]), [data-theme=dark] [data-accent=pink] { --accent: #ff73b3; --accent-soft: #602640; --on-accent: #270b18; }
[data-theme=dark]:is([data-accent=crimson]), [data-theme=dark] [data-accent=crimson] { --accent: #ff778d; --accent-soft: #632530; --on-accent: #280b10; }
[data-theme=dark]:is([data-accent=red]), [data-theme=dark] [data-accent=red] { --accent: #ff7c70; --accent-soft: #642722; --on-accent: #290b09; }
[data-theme=dark]:is([data-accent=orange]), [data-theme=dark] [data-accent=orange] { --accent: #ff8139; --accent-soft: #622b0a; --on-accent: #280d02; }
[data-theme=dark]:is([data-accent=amber]), [data-theme=dark] [data-accent=amber] { --accent: #fea702; --accent-soft: #553502; --on-accent: #221200; }
[data-theme=dark]:is([data-accent=yellow]), [data-theme=dark] [data-accent=yellow] { --accent: #f6da00; --accent-soft: #463d01; --on-accent: #1b1600; }
[data-theme=dark]:is([data-accent=lime]), [data-theme=dark] [data-accent=lime] { --accent: #b0f302; --accent-soft: #304503; --on-accent: #101a01; }
[data-theme=dark]:is([data-accent=graphite]), [data-theme=dark] [data-accent=graphite] { --accent: #d3d8de; --accent-soft: #3a3f45; --on-accent: #15181b; }

html { font-size: calc(16px * var(--text-scale)); }
body { margin: 0; background: var(--ground); color: var(--ink); font-family: system-ui, sans-serif; line-height: 1.5; }

.swatches { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .25rem 0; max-width: 24rem; margin: .4rem 0; }
.swatch { display: grid; place-items: center; min-height: 52px; padding: 0; border: 0; background: none; cursor: pointer; }
.swatch i { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: var(--accent); }
.swatch[aria-pressed=true] i { outline: 2px solid var(--accent); outline-offset: 3px; }
.swatch[aria-pressed=true] i::after { content: ''; width: 9px; height: 17px; margin-top: -4px; border: solid var(--on-accent); border-width: 0 3px 3px 0; transform: rotate(45deg); }
```

W `app.js` (nie ustawiaj kolorów przez atrybut `style` – blokuje to CSP w `index.html`):

```js
const ACCENTS = {
    green: 'Zielony', emerald: 'Szmaragdowy', teal: 'Morski', cyan: 'Turkusowy', azure: 'Błękitny', blue: 'Niebieski',
    indigo: 'Indygo', violet: 'Fioletowy', purple: 'Purpurowy', magenta: 'Fuksja', pink: 'Różowy', crimson: 'Malinowy',
    red: 'Czerwony', orange: 'Pomarańczowy', amber: 'Bursztynowy', yellow: 'Żółty', lime: 'Limonkowy', graphite: 'Grafitowy',
};
const knownAccent = (name) => Object.hasOwn(ACCENTS, name) ? name : 'green';

// In applyOptions(): document.documentElement.dataset.accent = knownAccent(<options>.accent);

function accentPicker(current, change) {
    const box = document.createElement('div');
    box.className = 'swatches';
    for (const [name, label] of Object.entries(ACCENTS)) {
        const swatch = document.createElement('button');
        swatch.className = 'swatch';
        swatch.dataset.accent = name;
        swatch.title = label;
        swatch.setAttribute('aria-label', label);
        swatch.setAttribute('aria-pressed', String(name === knownAccent(current)));
        swatch.append(document.createElement('i'));
        swatch.onclick = () => change(name);
        box.append(swatch);
    }
    return box;
}
```

Kolor paska stanu i tła okna w `MainActivity.java`: jasny `0xfff2f6f0`, ciemny `0xff000000`, zależnie od motywu, nie od akcentu.

### 7b. Compose (BrickID)

Cały `ui/theme/Theme.kt`:

```kotlin
package com.tomasz.brickscanner.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat

// Values come from DESIGN.md, shared by all of the user's apps.
class AccentTone(accent: Long, soft: Long, onAccent: Long) {
    val accent = Color(accent)
    val soft = Color(soft)
    val onAccent = Color(onAccent)
}

enum class Accent(val key: String, val light: AccentTone, val dark: AccentTone) {
    GREEN("green", AccentTone(0xFF2F7040, 0xFFD8ECD6, 0xFFFFFFFF), AccentTone(0xFFA4DC9F, 0xFF24402C, 0xFF10240F)),
    EMERALD("emerald", AccentTone(0xFF00743C, 0xFFC6EFD0, 0xFFFFFFFF), AccentTone(0xFF00FC89, 0xFF044A25, 0xFF011C0A)),
    TEAL("teal", AccentTone(0xFF037266, 0xFFB7F1E6, 0xFFFFFFFF), AccentTone(0xFF07FAE1, 0xFF014840, 0xFF001B17)),
    CYAN("cyan", AccentTone(0xFF02707E, 0xFFB5EFF9, 0xFFFFFFFF), AccentTone(0xFF0FE3FE, 0xFF01464F, 0xFF001A1E)),
    AZURE("azure", AccentTone(0xFF056B9F, 0xFFCAE8FE, 0xFFFFFFFF), AccentTone(0xFF29B2FF, 0xFF014263, 0xFF001829)),
    BLUE("blue", AccentTone(0xFF0056EF, 0xFFD5E4FE, 0xFFFFFFFF), AccentTone(0xFF77A6FE, 0xFF223B6C, 0xFF09152C)),
    INDIGO("indigo", AccentTone(0xFF520BFF, 0xFFDDE1FE, 0xFFFFFFFF), AccentTone(0xFF959DFE, 0xFF34366B, 0xFF12132C)),
    VIOLET("violet", AccentTone(0xFF8500FD, 0xFFE5DDFF, 0xFFFFFFFF), AccentTone(0xFFB393FE, 0xFF423166, 0xFF18102A)),
    PURPLE("purple", AccentTone(0xFFA303D6, 0xFFF1D8FF, 0xFFFFFFFF), AccentTone(0xFFD680FF, 0xFF4E2D5E, 0xFF1E0E26)),
    MAGENTA("magenta", AccentTone(0xFFB300A4, 0xFFFCD5F4, 0xFFFFFFFF), AccentTone(0xFFFF69EB, 0xFF582951, 0xFF230C20)),
    PINK("pink", AccentTone(0xFFC10174, 0xFFFED6E5, 0xFFFFFFFF), AccentTone(0xFFFF73B3, 0xFF602640, 0xFF270B18)),
    CRIMSON("crimson", AccentTone(0xFFC7054A, 0xFFFFD8DB, 0xFFFFFFFF), AccentTone(0xFFFF778D, 0xFF632530, 0xFF280B10)),
    RED("red", AccentTone(0xFFCB0015, 0xFFFED9D4, 0xFFFFFFFF), AccentTone(0xFFFF7C70, 0xFF642722, 0xFF290B09)),
    ORANGE("orange", AccentTone(0xFFA64701, 0xFFFEDAC9, 0xFFFFFFFF), AccentTone(0xFFFF8139, 0xFF622B0A, 0xFF280D02)),
    AMBER("amber", AccentTone(0xFF8C5A03, 0xFFFCDDB8, 0xFFFFFFFF), AccentTone(0xFFFEA702, 0xFF553502, 0xFF221200)),
    YELLOW("yellow", AccentTone(0xFF716400, 0xFFECE5B7, 0xFFFFFFFF), AccentTone(0xFFF6DA00, 0xFF463D01, 0xFF1B1600)),
    LIME("lime", AccentTone(0xFF4F7002, 0xFFD8EBC0, 0xFFFFFFFF), AccentTone(0xFFB0F302, 0xFF304503, 0xFF101A01)),
    GRAPHITE("graphite", AccentTone(0xFF4A4F55, 0xFFDFE2E6, 0xFFFFFFFF), AccentTone(0xFFD3D8DE, 0xFF3A3F45, 0xFF15181B));

    fun tone(dark: Boolean) = if (dark) this.dark else light

    companion object {
        fun of(key: String?) = entries.firstOrNull { it.key == key } ?: GREEN
    }
}

// Every role is given: one left out falls back to Material's own purple.
private fun scheme(tone: AccentTone, dark: Boolean): ColorScheme {
    val ground = if (dark) Color(0xFF000000) else Color(0xFFF2F6F0)
    val card = if (dark) Color(0xFF121A14) else Color(0xFFFFFFFF)
    val ink = if (dark) Color(0xFFE9EFE8) else Color(0xFF18211B)
    val soft = if (dark) Color(0xFF9EADA1) else Color(0xFF58655C)
    val line = if (dark) Color(0xFF29332B) else Color(0xFFE1E8DF)
    val tip = if (dark) Color(0xFF1B241D) else Color(0xFFEBEEE4)
    return (if (dark) darkColorScheme() else lightColorScheme()).copy(
        primary = tone.accent, onPrimary = tone.onAccent, primaryContainer = tone.soft, onPrimaryContainer = tone.accent,
        secondary = tone.accent, onSecondary = tone.onAccent, secondaryContainer = tone.soft, onSecondaryContainer = tone.accent,
        tertiary = tone.accent, onTertiary = tone.onAccent, tertiaryContainer = tone.soft, onTertiaryContainer = tone.accent,
        inversePrimary = tone.soft,
        background = ground, onBackground = ink,
        surface = card, onSurface = ink, surfaceVariant = tip, onSurfaceVariant = soft, surfaceTint = card,
        surfaceDim = ground, surfaceBright = card,
        surfaceContainerLowest = card, surfaceContainerLow = card, surfaceContainer = card,
        surfaceContainerHigh = card, surfaceContainerHighest = tip,
        inverseSurface = ink, inverseOnSurface = ground,
        outline = line, outlineVariant = line,
        error = if (dark) Color(0xFFFFB4AB) else Color(0xFFB3261E),
        onError = if (dark) Color(0xFF690005) else Color(0xFFFFFFFF)
    )
}

private fun text(size: Int, weight: FontWeight, line: Float) =
    TextStyle(fontSize = size.sp, fontWeight = weight, lineHeight = (size * line).sp, letterSpacing = 0.sp)

private val AppTypography = Typography(
    headlineMedium = text(28, FontWeight.Bold, 1.25f),
    headlineSmall = text(20, FontWeight.SemiBold, 1.25f), // titles of AlertDialog
    titleLarge = text(20, FontWeight.SemiBold, 1.25f),
    titleMedium = text(18, FontWeight.SemiBold, 1.25f),
    titleSmall = text(16, FontWeight.Medium, 1.5f),
    bodyLarge = text(16, FontWeight.Normal, 1.5f),
    bodyMedium = text(16, FontWeight.Normal, 1.5f),
    bodySmall = text(14, FontWeight.Normal, 1.5f),
    labelLarge = text(16, FontWeight.Medium, 1.5f),
    labelMedium = text(15, FontWeight.Normal, 1.5f),
    labelSmall = text(12, FontWeight.Medium, 1.5f)
)

private val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(14.dp),
    small = RoundedCornerShape(14.dp),
    medium = RoundedCornerShape(20.dp),
    large = RoundedCornerShape(28.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

// [themeOverride]: "system", "light" or "dark"; [accent]: a key of [Accent]; [textScale]: 0.9, 1, 1.15 or 1.3.
@Composable
fun BrickScanTheme(themeOverride: String = "system", accent: String = "green", textScale: Float = 1f, content: @Composable () -> Unit) {
    val dark = when (themeOverride) {
        "light" -> false
        "dark" -> true
        else -> isSystemInDarkTheme()
    }
    // The icons of the system bars follow the app's theme, not only the phone's.
    val view = LocalView.current
    val window = (view.context as? Activity)?.window
    if (window != null) {
        SideEffect {
            WindowCompat.getInsetsController(window, view).apply {
                isAppearanceLightStatusBars = !dark
                isAppearanceLightNavigationBars = !dark
            }
        }
    }
    val density = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(density.density, density.fontScale * textScale)) {
        MaterialTheme(colorScheme = scheme(Accent.of(accent).tone(dark), dark), typography = AppTypography, shapes = AppShapes, content = content)
    }
}
```

## 8. Co zmienić w której aplikacji

Stan kodu z 2026-12-24. Po wykonaniu usuń punkty danej aplikacji z jej kopii pliku.

### Przepiśnik (2.2) – wzór, najmniej pracy

1. Wstaw CSS i JS z 7a w miejsce obecnych kolorów `:root`; `accent: 'green'` do `DEFAULTS.options`; ustawienie `data-accent` w `applyOptions()`.
2. W `drawSettings()` dodaj „Kolor akcentu” między „Wygląd” a „Wielkość tekstu”.
3. „Zapisuj kopię sam, raz w tygodniu” przenieś z „Przepisy i zakupy” do „Kopia zapasowa”.
4. Dopisek na dole zamień na sekcję „O aplikacji” z nagłówkiem.
5. „Ptaszek” pola wyboru: `var(--on-accent)` zamiast `var(--card)`.

### BrickID (1.14.3) – motyw gotowy, ustawienia od nowa

1. Podmień `Theme.kt` na 7b. Akcent i wielkość tekstu: klucze `accent` i `text_scale` w `SettingsRepository`, pola z wartością domyślną w `BackupSettings`, przekazanie do `BrickScanTheme` w `MainActivity`.
2. Obwódka znalezionego klocka w `BoundingBoxImage.kt` (`#00E676`) i elementy na podglądzie aparatu zostają bez zmian.
3. Zamiast `Switch`, `RadioButton`, `OutlinedButton` i `HorizontalDivider` – elementy z rozdziałów 5 i 6. Wspólne komponenty umieść w `ui/components`. Pole wyboru narysuj samodzielnie: `Checkbox` z Material ma inny kształt.
4. Sekcje własne:
   - **Skanowanie:** Domyślna kategoria ›, Miniatura figurki (3 chipy), Dźwięk migawki, Wibracja migawki
   - **Wyniki i eksport:** pięć obecnych pól „Ukryj…”
   - **Źródła:** Instrukcje – ile z ilu ›, Sklepy – ile z ilu ›
   - **Sortowanie:** Historia ›, Ulubione ›
   - **Kolekcja:** Importuj z pliku, Odśwież katalog figurek, Statystyki ›
   - **O aplikacji:** wersja i kafelek otwierający obecny ekran „O aplikacji”
5. Ikona „i” znika z górnego paska, skoro ten ekran otwiera się z ustawień. Zostaje zębatka.
6. Wszystkie nowe napisy po polsku i po angielsku; wspólne dosłownie z rozdziału 6.
   `AlertDialog` z potwierdzeniami zamień na arkusz, `Toast` na Snackbar.
7. Usuń nieużywane `brick_red` i `brick_red_dark` z `colors.xml`, jeśli nic się do nich nie odwołuje.

## 9. Sprawdzenie na koniec

- [ ] Sekcje 1–3 i dwie ostatnie mają te same nazwy, ikony i kolejność co w rozdziale 6.
- [ ] Zmiana akcentu od razu zmienia każdy ekran, także po ponownym uruchomieniu; nigdzie nie został stary kolor.
- [ ] Zrzut ekranu ustawień położony obok zrzutu z Przepiśnika różni się tylko sekcjami własnymi.
- [ ] Obejrzane w obu motywach z akcentem zielonym, niebieskim i czerwonym.
- [ ] Przy „Bardzo duża” nic się nie ucina ani nie nachodzi, na ekranie szerokości 360 dp.
- [ ] Dotychczasowe ustawienia przetrwały aktualizację; stara kopia zapasowa się wczytuje.
- [ ] Szukanie `#` w CSS i `Color(` w Kotlinie pokazuje kolory tylko w definicji motywu, na zdjęciach i w podglądzie aparatu.
