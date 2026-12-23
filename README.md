# Containerlabels printen

Typ een woord, druk op Enter en print labels voor containers. Altijd vette Arial, in hoofdletters, over de volle breedte.

- **Grote container:** één woord, vier keer onder elkaar op A4 (één label per kant).
- **Kleine containers:** meerdere woorden met een komma ertussen, elk één keer op A5-formaat, drie per A5. Op A4 passen twee A5'jes naast elkaar.
- **Inhoud van een doos:** een kopje met een lijst eronder, A4 of A5 breed. Het label groeit mee; korte lijsten komen samen op één vel.

Rondom elk woord blijft 20 mm wit voor tape (`TAPE` in `public/app.js`).

Print op ware grootte (100%).

## Online zetten

Koppel deze repo in Netlify via **Add new site > Import an existing project**. `netlify.toml` regelt de rest; er is geen build.

Open daarna het webadres op je telefoon en kies **Zet op beginscherm**.

## Lokaal draaien

    python3 -m http.server -d public 8000
