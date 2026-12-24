# Murgil

Web per aprendre català, gallec o basc des de qualsevol de les altres dues llengües. Aquesta primera versió té la unitat 1 («Hola») del curs inicial A1 en les sis direccions: quatre lliçons, un diàleg final i un repàs espaiat.

> **Esborrany.** Cap docent no ha revisat encara els textos. Les frases en basc no s'han contrastat amb cap font i les de gallec només en part.

## Engegar-la

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # deixa la web a dist/, a punt per a qualsevol allotjament estàtic
```

## Corregir o ampliar els textos

Tot el contingut és a [`content/unit-01.json`](content/unit-01.json). Cada frase s'escriu una sola vegada en les tres llengües, i una correcció arriba a tots els cursos que la fan servir.

| Camp | Què és |
| --- | --- |
| `ca`, `gl`, `eu` | La frase en cada llengua |
| `accept` | Altres respostes correctes |
| `gap` | Exercici d'omplir el buit: primer la paraula correcta, després les falses |
| `asSource` | Traducció que es mostra quan la frase anomena la llengua que s'aprèn |
| `lessons` | Quines frases surten a cada tipus d'exercici |
| `notes` | La nota de gramàtica de cada curs (`ca-eu` és basc des del català) |

Els textos dels botons són a `src/ui.ts`. `npm test` comprova que les sis direccions es poden completar.

## Àudio

Si hi ha un fitxer a `content/audio/1/<llengua>/`, l'app el fa servir (`05.mp3` per a la frase 5, `d1.mp3` per a la primera línia del diàleg). Si no, llegeix la frase la veu del dispositiu, i si tampoc n'hi ha, l'exercici mostra el text.

`scripts/generate_audio.py` genera els fitxers amb les veus de [HiTZ](https://github.com/hitz-zentroa/aHoTTS). Encara no s'ha executat. Les dades de les veus catalanes són CC BY-SA 4.0 i les gallegues i basques CC BY 4.0: cal citar-les a l'app si s'hi afegeixen.

## Què falta

- Revisió dels textos per una persona competent en cada llengua.
- Les unitats 2 a 12. L'app només carrega la unitat 1; `src/content.ts` és on s'hi afegiran les altres.
- Comptes d'usuari. El progrés i els errors marcats es desen només al navegador de cada persona.
