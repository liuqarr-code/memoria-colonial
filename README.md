# Memòria Colonial del Franquisme

Web bilingüe y mapa documental con chatbot online mediante DeepInfra.

## Arranque en Scatolotto

Requiere Node.js 22 o posterior. No requiere paquetes npm ni GPU.

1. Copiar `.env.example` a `.env` en el servidor.
2. Introducir la clave en `DEEPINFRA_API_KEY`. Nunca subir `.env` a GitHub.
3. Ejecutar `node --env-file=.env server/start.mjs`.
4. Configurar el proxy HTTPS de la web hacia `127.0.0.1:3000`, incluyendo `/api/chat` y desactivando el buffering para esa ruta.
5. Mantener el proceso mediante systemd o el gestor de servicios existente.

El mismo proceso sirve la web y el chat, evitando configurar CORS. No exponer el puerto directamente a Internet. Los dos JSON `dist/data-es.json` y `dist/data-ca.json` son la fuente factual del asistente. El modelo por defecto es `Qwen/Qwen3-32B`; se puede cambiar con `DEEPINFRA_MODEL`.

## Publicación Sites

`python scripts/build-server.py` genera un Worker con la web y las fichas incorporadas. Configurar `DEEPINFRA_API_KEY` como secreto de ejecución en Sites y volver a desplegar. La clave no se incluye en el código generado. El directorio `dist/server/` es generado y se reconstruye con este comando; no se versiona. En el entorno de pruebas, `DEEPINFRA_MODEL` está configurado como `Qwen/Qwen3-Next-80B-A3B-Instruct`.

## Límites

800 caracteres por pregunta, cuatro mensajes previos recortados, tres pasajes documentales, hasta 1024 tokens de salida. Límite básico de 12 peticiones/minuto por IP en memoria: se reinicia al reiniciar el proceso y no es un límite global entre réplicas. En producción usar además límites persistentes de presupuesto/peticiones en el alojamiento o proveedor. Tras proxy, el servidor Node agrupa las conexiones por IP del proxy hasta configurar direcciones de cliente de un proxy de confianza.

El chat devuelve mensajes claros si falta la clave, no hay evidencia, se supera el límite o falla el proveedor. No guarda conversaciones en disco ni registra claves o preguntas. El control documental reduce errores, pero requiere revisión de calidad. La interfaz ya no incluye lectura de voz.

## Verificación

`node --test server/chat.test.mjs` prueba el servicio con un proveedor simulado; una prueba real requiere la clave y saldo de DeepInfra.
