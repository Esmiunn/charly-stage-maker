# Charly Stage Maker

Planificador de escenarios para eventos: tarimas, truss, pantallas LED con testcard, luces, parlantes, músicos, cotas y hoja PDF con rótulo. Pensado para usarse sin saber AutoCAD.

![Logo](app/logo/charly-logo.svg)

## Instalar

1. Entrar a la página **Releases** de este repositorio.
2. Descargar `Charly-Stage-Maker-Setup-X.Y.Z.exe` y abrirlo.
3. Si Windows muestra "Windows protegió su PC", tocar **Más información → Ejecutar de todas formas** (pasa porque el programa no está firmado; es una sola vez).

La app queda con un acceso directo en el escritorio.

### Mac

1. Descargar el .dmg: `mac-arm64` para Mac con chip Apple (M1, M2, M3, M4) o `mac-x64` para Mac con Intel.
2. Abrirlo y arrastrar **Charly Stage Maker** a la carpeta Aplicaciones.
3. La primera vez, macOS no la deja abrir porque no está firmada por Apple: ir a **Configuración del Sistema → Privacidad y seguridad** y tocar **Abrir de todos modos**.

En Mac la app avisa cuando hay una versión nueva y abre esta página para descargarla (instalar sola requiere el certificado pago de Apple).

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

Eso sube el número de versión (1.0.0 → 1.0.1), crea la etiqueta `v1.0.1` y la sube a GitHub. GitHub Actions arma el instalador y lo publica en Releases (tarda unos 5 minutos). A partir de ahí, la app de Charly avisa que hay actualización.
