# El Bote Salvavidas (*Lifeboat Debate*) — 3iS

Aplicación web multijugador en tiempo real pensada para romper el hielo en reuniones de trabajo (sin registros, acceso por enlace o código de sala).

## Cómo se juega

1. **Ingresar:** Cada participante coloca su nombre, selecciona su sexo y elige su estilo de avatar.
2. **Instrucciones:** Cada jugador lee las reglas y confirma que las entendió antes de entrar a la sala.
3. **Roles secretos:** El administrador inicia la partida y el sistema asigna un personaje secreto a cada jugador (solo visible para sí mismo).
4. **Escribir argumento (45s) y votar (15s):** Cada tripulante a bordo escribe su argumento de supervivencia y los demás votan si es **Válido (positivo)** o **No válido**.
5. **Caída al agua:** Al cierre de la ronda cae al agua quien menos votos positivos obtuvo, pero **sigue votando** en las rondas siguientes hasta que quede 1 único sobreviviente.
6. **Premio extra:** Al salir el ganador, todos los demás compiten por ser el primero en adivinar su rol secreto.

## Desarrollo local

```bash
npm install
npm run dev
```

La sincronización en tiempo real usa [Playroom](https://joinplayroom.com). Para usar tu propio proyecto, crea uno en dev.joinplayroom.com y guarda su Game ID en un archivo `.env` en la raíz (no se sube al repositorio):

```bash
VITE_PLAYROOM_GAME_ID=tu-game-id
```

## Publicar con GitHub Pages

El workflow `.github/workflows/deploy.yml` publica el sitio con cada push a `main`. Antes, crea la variable `VITE_PLAYROOM_GAME_ID` en **Settings → Secrets and variables → Actions → Variables** y elige **GitHub Actions** como origen en **Settings → Pages**.
