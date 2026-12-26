<img src="public/icon-192.png" alt="" width="96">

# Evaflix

[Español](#español) · [English](#english)

## Español

App web para puntuar películas y series con tu gente y comparar las notas. Está pensada para el móvil y se puede instalar como una app más.

**App:** https://adlopp.github.io/evaflix/

> [!IMPORTANT]
> **El acceso es privado.** Hice Evaflix para usarla yo con unas pocas personas más. Puedes crear una cuenta, pero no podrás entrar hasta que yo la apruebe. Si no nos conocemos, lo normal es que no la apruebe.

### Qué hace

- Puntúa películas y series del 1 al 10, con medios puntos.
- En las series, cada temporada se puntúa entera o capítulo a capítulo, y la media se calcula sola.
- Muestra la nota de cada persona y la media final.
- Tiene una lista compartida de pendientes de ver.
- Permite marcar cada título como Viendo, Esperando o Visto. Ese estado solo lo ve quien lo marca.
- Incluye modo oscuro y modo claro.

### Cómo está hecha

React, TypeScript y Vite, con Firebase para las cuentas y los datos, y GitHub Pages para publicarla. Los datos y las imágenes de películas y series vienen de [TMDB](https://www.themoviedb.org/).

### Montar tu propia copia

El código apunta a mi proyecto de Firebase, donde también necesitarías mi permiso. Para tener una copia independiente:

1. Crea un proyecto de Firebase con acceso por correo y contraseña y una base de datos Firestore.
2. Pon la configuración de tu proyecto en `src/lib/firebase.ts`.
3. Copia `.env.example` a `.env` y añade tu clave de TMDB.
4. Instala y arranca la app con `npm install` y `npm run dev`, y crea tu cuenta.
5. Copia el UID de tu usuario desde Firebase y ponlo en `src/lib/admin.ts` y en `firestore.rules`. Así serás tú quien apruebe las cuentas.
6. Publica `firestore.rules` en tu proyecto de Firebase.

Si la publicas en otra dirección, cambia también `/evaflix/` en `vite.config.ts`.

## English

A web app for rating films and TV series with your people and comparing scores. It is designed for phones and can be installed like any other app.

**App:** https://adlopp.github.io/evaflix/ (the interface is in Spanish)

> [!IMPORTANT]
> **Access is private.** I built Evaflix for myself and a few other people. You can create an account, but you won't be able to get in until I approve it. If we don't know each other, I most likely won't.

### What it does

- Rate films and series from 1 to 10, in half points.
- For series, rate each season as a whole or episode by episode, and the average is worked out for you.
- See each person's score and the final average.
- Keep a shared list of things to watch.
- Mark each title as Watching, Waiting or Watched. Only the person who sets that status can see it.
- Switch between dark and light mode.

### How it's built

React, TypeScript and Vite, with Firebase for accounts and data, and GitHub Pages for hosting. Film and series data and images come from [TMDB](https://www.themoviedb.org/).

### Running your own copy

The code points to my Firebase project, where you would also need my approval. To run an independent copy:

1. Create a Firebase project with email and password sign-in and a Firestore database.
2. Put your project's configuration in `src/lib/firebase.ts`.
3. Copy `.env.example` to `.env` and add your TMDB key.
4. Install and start the app with `npm install` and `npm run dev`, then create your account.
5. Copy your user's UID from Firebase into `src/lib/admin.ts` and `firestore.rules`. This makes you the one who approves accounts.
6. Publish `firestore.rules` to your Firebase project.

If you host it at a different address, also change `/evaflix/` in `vite.config.ts`.

---

This product uses the TMDB API but is not endorsed or certified by TMDB.
