# Signál

Idle hra v prohlížeči o laboratoři hlubokého vesmíru: kupuješ uzly, propojuješ je dráty a stavíš linku, která ze šumu z vesmíru udělá objevy a teorie. Cílem je navázat kontakt.

**Hrát: https://tomjuchelka.github.io/sugo/**

![Ukázka hry](dev/shots/demo.png)

## Jak se hraje

- Uzly se kupují na spodní liště a tažením se rozmístí.
- Dráty se táhnou z pravého kolečka (výstup) do levého (vstup). Jeden výstup může vést do více uzlů, dělí se rovným dílem.
- Archiv mění cokoli na kredity, Laboratoř na poznání pro výzkum.
- Energie je strop: když spotřeba přesáhne výrobu, celá laboratoř zpomalí.
- Klepnutím na uzel ho vylepšíš, vypneš nebo prodáš.
- Hra běží i zavřená (nejvýš 4 hodiny) a sama se ukládá. Tlačítko 💾 Uložit nabízí tři ruční pozice a zálohu do souboru.

## Jazyky a hlas

Tlačítkem 🌐 se přepíná jazyk (čeština, angličtina, němčina) a zapíná hlas, který čte úkoly, popisy uzlů, výzkum a nápovědu.

Hlas používá nahrávky z ElevenLabs uložené ve `voice/`. Vyrobí je `node dev/voice.js` (potřebuje klíč v proměnné `ELEVENLABS_API_KEY` nebo v souboru `dev/.elevenlabs-key`; `--dry` jen vypíše texty). Kde nahrávka chybí, mluví hlas zabudovaný v prohlížeči.

## Ovládání

- kolečko myši nebo dva prsty – přiblížení, tažení pozadí – posun
- mezerník – vycentrovat, `V` výzkum, `U` vylepšit vybraný uzel
- `Delete` nebo pravé tlačítko – odpojit drát
- `Ctrl+S` uložit, `F` celá obrazovka, `M` zvuky, `H` hudba

## Spuštění u sebe

```
python3 -m http.server 8007
```

a otevřít http://localhost:8007/. Testy: `node dev/sim.js` (logika) a `node dev/ui-smoke.js` (ovládání a panely).

## Licence

Všechna práva vyhrazena, viz [LICENSE](LICENSE). Hudba v pozadí (`music/the-last-ascent.mp3`, „The Last Ascent“) byla vytvořena autorem hry pomocí AI nástroje Gemini.
