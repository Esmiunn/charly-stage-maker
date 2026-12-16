# Charly Stage Maker

Planificador de escenarios para eventos: tarimas, truss, pantallas LED con testcard, luces, parlantes, músicos, cotas y hoja PDF con rótulo. Pensado para usarse sin saber AutoCAD.

![Logo](app/logo/charly-logo.svg)

## Dónde está cada cosa

- **Este repo**: el código (privado).
- **[charly-stage-maker-releases](https://github.com/Esmiunn/charly-stage-maker-releases)**: los instaladores (público). De ahí descarga la gente y de ahí buscan actualizaciones las apps instaladas.
- **[Página de la suite](https://esmiunn.github.io/charly-suite/)**: el link para compartir.

Para publicar, GitHub Actions necesita el secreto `RELEASES_TOKEN` (Settings → Secrets and variables → Actions): un token *fine-grained* con permiso **Contents: Read and write** solo sobre `charly-stage-maker-releases`. Cuando vence, se crea otro y se reemplaza el secreto.

## Instalar

1. Entrar a [la última versión](https://github.com/Esmiunn/charly-stage-maker-releases/releases/latest).
2. Descargar `Charly-Stage-Maker-Setup-X.Y.Z.exe` y abrirlo.
3. Si Windows muestra "Windows protegió su PC", tocar **Más información → Ejecutar de todas formas** (pasa porque el programa no está firmado; es una sola vez).

La app queda con un acceso directo en el escritorio.

### Mac

1. Descargar el .dmg: `mac-arm64` para Mac con chip Apple (M1, M2, M3, M4) o `mac-x64` para Mac con Intel.
2. Abrirlo y arrastrar **Charly Stage Maker** a la carpeta Aplicaciones.
3. Abrirla **desde Aplicaciones** (no desde el .dmg). La primera vez macOS la frena porque no está firmada por Apple: ir a **Configuración del Sistema → Privacidad y seguridad** y tocar **Abrir de todos modos**.

Eso se hace **una sola vez**: al abrirse, la app se saca la marca de "descargado de internet" y macOS no vuelve a preguntar. Las actualizaciones las descarga e instala la propia app, así que tampoco vuelven a preguntar.

Si igual sigue preguntando, en la app Terminal se puede correr una vez:

```
xattr -dr com.apple.quarantine "/Applications/Charly Stage Maker.app"
```

## Actualizaciones

Cada vez que se abre, la app se fija si hay una versión nueva publicada acá. Si la hay, avisa, la descarga sola y pregunta **"Actualizar ahora"**. Los proyectos guardados no se pierden.

## Para el que programa

```
npm install      # primera vez
npm start        # abrir la app para probar
```

El dibujo está todo en `app/index.html`. Las librerías (three.js, OrbitControls, jsPDF) están en `app/vendor/` para que funcione sin internet.

### Publicar una versión nueva

Con los cambios ya guardados en git:

```
npm run publicar
```

Eso sube el número de versión (1.0.0 → 1.0.1), crea la etiqueta `v1.0.1` y la sube a GitHub. GitHub Actions arma el instalador y lo publica en el repo de descargas (tarda unos 5 minutos; la de Mac a veces más). A partir de ahí, la app de Charly avisa que hay actualización.
