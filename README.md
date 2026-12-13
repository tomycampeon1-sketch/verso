# Verso — cuaderno de poesía

App para escribir poesía que se instala en Windows, Android e iPhone (es una PWA: una sola app web instalable).

## Qué tiene
- Carpetas (con arrastrar y soltar), buscador y papelera
- Editor con negrita, cursiva, subrayado, tachado, colores, resaltado, fuentes y tamaños por selección, alineación, subtítulos, citas y separador de estrofas
- 9 temas de color, color de acento propio, 13 fuentes, tamaño, interlineado y ancho de hoja
- Panel de **métrica y rima**: sílabas métricas por verso (con sinalefas y ley del acento final), nombre del metro y esquema de rima (consonante/asonante)
- **Versiones**: guardado automático cada 10 minutos y al cambiar de poema; restaurar cualquier versión (Ctrl+S guarda una a mano)
- **IA**: “Abrir en Claude” (usa tu suscripción de claude.ai) y Gemini integrado (gratis con una key de Google AI Studio)
- Modo foco, exportar a PDF / texto, copia de seguridad en archivo
- **Sincronización** entre dispositivos con Firebase (login con Google), funciona sin conexión

## Instalar
- **Windows**: abrí la página en Chrome o Edge → ícono de instalar en la barra de direcciones.
- **Android**: Chrome → menú ⋮ → *Instalar app*.
- **iPhone**: Safari → Compartir → *Agregar a inicio*.

## Desarrollo
```bash
npm install
npm run dev      # servidor local
npm run build    # genera dist/
```
Cada push a `main` se publica solo en GitHub Pages (ver `.github/workflows/deploy.yml`).

## Firebase
La configuración se puede pegar desde Ajustes dentro de la app, o fijarla en `src/firebase-config.js`.
Las reglas de seguridad de Firestore están en `firestore.rules`.
