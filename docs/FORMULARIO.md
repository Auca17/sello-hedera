# Respuestas para el formulario de entrega (Track Hedera · VÉRTICE)

> Enviar **antes de las 23:29** (el formulario recomienda 30 min de margen; cierra 23:59).
> Si se reenvía, usar **exactamente el mismo nombre de proyecto**.

## Página 1 — Datos (completa quien entrega)
- **Nombre y apellido:** _(quien entrega)_
- **DNI:** _(quien entrega)_
- **Email:** _(quien entrega)_

## Proyecto y equipo
**Nombre del proyecto y equipo:**
```
Sello — Equipo Sello
```

**Descripción del proyecto** (máx. 100 palabras; esta tiene 98):
```
Sello convierte cada obra de arte física en un certificado vivo en Hedera. La artista certifica su obra y pega una etiqueta QR: cualquiera la escanea y ve si es original, quién es el dueño y toda su historia. Cuando la obra se revende, Hedera Token Service le paga automáticamente el 10 % a la artista en la misma transacción; si alguien la transfiere sin pagar, igual cobra una regalía mínima. Un contrato inteligente registra las colecciones oficiales y delata falsificaciones. Resolvemos dos problemas de artistas de Mendoza: obras falsificadas y reventas de las que nunca cobran nada.
```

**Cantidad de integrantes:** `3`

**Integrantes** (completar emails):
```
Augustus Rufino, EMAIL
Nahuel Quiroga, EMAIL
Julia Morandini, EMAIL
```

**Participación presencial:** ☑ Confirmamos que todos los integrantes participan de forma presencial.

**¿Presentan este proyecto también en otro track?** ☑ `No presentamos en otros tracks`
> Sello es un proyecto nuevo, distinto al del otro track. No marcar Stellar.

## Validación del problema
**Evidencia de validación del problema** (lista para pegar; todo es verificable):
```
El problema es estructural: el derecho de participación del artista sobre las reventas existe en la ley, pero no hay ningún mecanismo práctico para que un artista independiente lo cobre; hoy depende de enterarse de la reventa y reclamar a mano. Lo mismo pasa con la autenticidad: los certificados en papel se pierden, se copian y no dicen quién es el dueño actual.

Validamos que la solución funciona en la red real: en Hedera testnet, una reventa de 200 HBAR le pagó 20 HBAR a la artista en la misma transacción, sin intermediarios (https://hashscan.io/testnet/transaction/0.0.11655314@1795911963.655406597). Nuestro test de punta a punta lo comprueba con montos exactos (7/7 controles), y una colección falsa con el mismo nombre queda marcada como NO oficial (https://sello-hedera.vercel.app/obra/0.0.11655686/1).

Próximo paso de validación con usuarios: piloto con una feria o galería de Mendoza para medir cuántas reventas pasan por Sello y cuánto cobran los artistas.

Respaldo: https://github.com/Auca17/sello-hedera (README y tests).
```
> Si hablaron con algún artista o galería, agréguenlo al principio con nombre del lugar y qué les dijeron: suma mucho.

## Uso de Hedera
**Servicios utilizados:** ☑ Hedera Token Service (HTS) · ☑ Hedera Consensus Service (HCS) · ☑ Hedera Smart Contract Service (HSCS)

**ID de transacción o enlace a HashScan** (reventa con regalía automática):
```
https://hashscan.io/testnet/transaction/0.0.11655314@1795913123.266026981
```

## Entregables
- **Repositorio de GitHub:** `https://github.com/Auca17/sello-hedera`
- **Demo funcional:** `https://sello-hedera.vercel.app`
- **Video demo:** _(link YouTube no listado o Drive público — máx. 5 min — OBLIGATORIO)_
- **Pitch deck en PDF:** _(link Drive público al PDF exportado de /pitch)_

## Originalidad
**¿Extienden un proyecto anterior?** `No`

**¿Qué existía antes y qué se desarrolló durante la ideathon?**
```
No existía nada de Sello antes de la ideathon: el repositorio se creó hoy y todo el código se escribió durante el evento (backend Node/Express con el SDK de Hedera, colección NFT con regalías nativas, historial en HCS, contrato inteligente de registro oficial, verificación pública vía Mirror Node, frontend, tests y deploy). Usamos solo librerías open source públicas (@hiero-ledger/sdk, Express, qrcode, pdfkit, ethers, solc) y patrones generales de estructura de proyecto y despliegue.
```

## Declaraciones
- ☑ Leímos y aceptamos las reglas del evento.
- ☑ El repositorio no tiene commits posteriores al cierre de entregas. → **No commitear ni pushear después de las 23:59.**
- ☑ La información es veraz y los enlaces seguirán públicos hasta el anuncio de resultados.

**Comentarios adicionales** (opcional):
```
Todo corre en Hedera testnet y es verificable: colección 0.0.11655320 (HTS con regalía nativa 10 % + 1 % y fallback 5 ℏ), topic HCS 0.0.11655315, contrato SelloRegistry 0.0.11655628. Demo de detección de falsificación: https://sello-hedera.vercel.app/obra/0.0.11655686/1. Las cuentas de la demo son custodiadas por el servidor (testnet); wallets reales son el próximo paso.
```
