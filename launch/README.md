# Il giorno del lancio

1. Scegliere quale versione va online e dove (hosting e dominio laluna.com).
2. In `translations/build.py` cambiare `BASE` in `https://laluna.com/`, poi `python3 translations/build.py`.
3. Togliere `noindex, nofollow` da tutte le pagine e la scritta "Design concept".
4. In `404.html` cambiare i percorsi `/nome-repo/` in `/`.
5. Mettere `sitemap.xml` nella cartella principale e inviarla a Google Search Console.
6. Impostare i rinvii 301 di `redirects.csv` (vecchio indirizzo, nuovo indirizzo).
7. I vecchi articoli del blog sono in `journal/` (68, in inglese). 18 non sono stati portati (avvisi Covid, offerte scadute, un doppione, i due sullo chef): i loro indirizzi rimandano alla pagina più adatta.

# Cambiare un testo

Si modifica la pagina inglese, poi la stessa frase in `translations/texts.json` (it, es, fr), poi si lancia `python3 translations/build.py`.
Le cartelle `it/`, `es/` e `fr/` vengono riscritte ogni volta: non vanno modificate a mano.

# Cambiare o aggiungere un articolo

Gli articoli sono in `translations/journal.json`. Si modifica lì, poi si lancia `python3 translations/build.py`.
La cartella `journal/` viene riscritta ogni volta: non va modificata a mano.
