# El Bote Salvavidas (*Lifeboat Debate*) — 3iS

Aplicación web multijugador en tiempo real pensada para romper el hielo en reuniones de trabajo (sin registros, acceso por enlace o código de sala).

## Cómo se juega

1. **Ingresar:** Cada participante coloca su nombre, selecciona su sexo y elige su estilo de avatar.
2. **Instrucciones:** Cada jugador lee las reglas y confirma que las entendió antes de entrar a la sala.
3. **Roles secretos:** El administrador inicia la partida y el sistema asigna un personaje secreto a cada jugador (solo visible para sí mismo).
4. **Escribir argumento (45s) y votar (15s):** Cada tripulante a bordo escribe su argumento de supervivencia y los demás votan si es **Válido (positivo)** o **No válido**.
5. **Caída al agua:** Al cierre de la ronda cae al agua quien menos votos positivos obtuvo, pero **sigue votando** en las rondas siguientes hasta que quede 1 único sobreviviente.
6. **Premio extra:** Al salir el ganador, todos los demás compiten por ser el primero en adivinar su rol secreto.

### Grupos grandes: salas y final

- **El administrador dirige y no juega.** Configura la partida, la inicia y sigue todo desde su pantalla.
- **Hasta 15 jugadores** se juega en una sola sala.
- **Con más de 15**, al iniciar la partida los jugadores se reparten al azar en salas de hasta 8 (casi siempre de 6 a 8). Cada sala juega su propia partida en paralelo.
- **Final:** el sobreviviente de cada sala pasa a la final, que empieza sola unos segundos después de que termine la última sala (o antes, si el administrador la inicia). Si en una sala se hunde el bote, nadie de esa sala pasa. Los demás ven la final en directo.
- **Panel del administrador:** muestra cómo va cada sala, deja entrar a mirar cualquiera de ellas y, al final, el campeón.
- **Cada sala tiene su propia conexión.** Al iniciar, cada jugador pasa solo (la página se recarga) a la sala de Playroom de su mesa, y luego a la de la final. Si alguien de una sala tiene mala conexión, solo frena a su sala. El administrador no necesita moverse: su panel sigue cada sala por dentro. Si su pestaña se recarga, el panel recupera la sesión y las salas siguen jugando sin él.
- **Llegadas tarde:** una vez iniciada la partida no se puede entrar. Quien llegue tarde ve el aviso «La partida inició y te conectaste tarde»; cuando empieza la final puede verla en directo, y pasa a la sala de espera cuando el administrador abra una nueva partida.

## Desarrollo local

```bash
npm install
npm run dev
```

## Publicar en vivo con GitHub Pages

El proyecto incluye el workflow `.github/workflows/deploy.yml`. Después de subir el código a `main`:

1. Ve a **Settings → Pages** en tu repositorio de GitHub.
2. En **Build and deployment → Source**, selecciona **GitHub Actions**.
3. En menos de 1 minuto la aplicación quedará publicada en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.
