# Guion del pitch · Sello

**Equipo:** Augustus Rufino · Nahuel Quiroga · Julia Morandini — estudiantes de Informática.
**Duración objetivo:** ~3:30 (versión corta de 3:00 al final).
**Soporte:** https://sello-hedera.vercel.app/pitch en pantalla completa (tecla **F**, avanzar con **→**).

**Pestañas abiertas antes de empezar:**
1. `/pitch`
2. Certificado original: https://sello-hedera.vercel.app/obra/0.0.11655320/10
3. Reventa en HashScan: https://hashscan.io/testnet/transaction/0.0.11655314@1795913123.266026981
4. Certificado falso: https://sello-hedera.vercel.app/obra/0.0.11655686/1
5. (Opcional) `/artista` para certificar en vivo

**Reparto de voces:** 🅰 Augustus · 🅽 Nahuel · 🅹 Julia (cámbienlo como les quede cómodo).

---

## 1 · Apertura — el gancho [0:00 – 0:15] · 🅰
**Slide:** Portada "Sello."

> "Imagínense que pintan un cuadro, lo venden en una feria de Mendoza por 40 dólares… y dos años después alguien lo revende a 400. ¿Cuánto cobra la artista de esa reventa? **Cero.**
> Somos Augustus, Nahuel y Julia, estudiantes de Informática, y hicimos **Sello**: certificados vivos para obras de arte. **Cada vez que tu obra cambia de manos, cobrás.**"

## 2 · El problema [0:15 – 0:45] · 🅰
**Slide:** "El arte se revende."

> "El mercado del arte físico tiene tres problemas que nadie resolvió para el artista chico:
> **Uno, las falsificaciones.** En una feria o una galería, el comprador no tiene forma de saber si la obra es original.
> **Dos, la reventa.** Cuando una obra se revalúa, toda la ganancia queda en manos de quien la revende. En Argentina existe el derecho de participación del artista sobre las reventas, pero en la práctica un artista independiente **nunca lo cobra**: no se entera, no puede rastrearlo y no puede hacerlo cumplir.
> **Tres, el certificado de papel.** Se pierde, se falsifica y no dice quién es el dueño hoy."

## 3 · La solución [0:45 – 1:05] · 🅽
**Slide:** "Tres pasos. Sin confiar en nadie."

> "Sello lo resuelve en tres pasos.
> **Uno:** la artista certifica la obra y se crea un NFT en Hedera, que es su certificado digital.
> **Dos:** pega una etiqueta QR atrás del cuadro o en la base de la cerámica. Cualquiera la escanea y ve si es original, quién es el dueño y toda su historia.
> **Tres:** cada vez que la obra se revende, **la regalía le llega a la artista automáticamente**. No la cobramos nosotros, no hay que confiar en nadie: **la cobra la red.**"

## 4 · Demo en vivo [1:05 – 1:55] · 🅽  ← el momento clave
**Slide:** "Escaneá con tu celular." (QR grande)

> "Los invito a escanear el QR con el celular." *(esperar 3 segundos)*
> *(pestaña 2)* "Esta es **Zonda**, de Lucía Ferrer. Arriba: **obra original certificada** y **colección oficial**, verificada en un contrato inteligente. Abajo, su historia: la certificó la artista, la compró Galería Andes por 40 HBAR y la revendió a un coleccionista por 90.
> Y acá está lo importante: **la artista ya cobró 9 HBAR de regalía** por esa reventa, sin que nadie le pague a mano."
> *(pestaña 3, HashScan)* "Y esto no está en nuestra base de datos: es la transacción real en Hedera. En **una sola transacción** el comprador paga, el NFT cambia de dueño y la red separa el 10 % para la artista."

*Opcional si hay buena conexión (+20 s):* pestaña 5 → certificar una obra en vivo → mostrar su certificado nuevo.

## 5 · Por qué Hedera — integración [1:55 – 2:15] · 🅹
**Slide:** "La red hace el trabajo pesado."

> "Usamos cuatro servicios de Hedera, y cada uno cumple una función real:
> **Token Service**: un NFT por obra con **regalía nativa**. No escribimos un contrato para cobrar regalías: lo hace la red. Y si alguien intenta pasar la obra sin pagar, Hedera igual le cobra 5 HBAR para la artista.
> **Consensus Service**: el historial inmutable de cada obra, y también cuenta cada verificación.
> **Smart Contract**: el registro oficial de colecciones, que es nuestra defensa contra falsificaciones.
> **Mirror Node**: cualquiera verifica gratis, sin cuenta y sin confiar en nosotros."

## 6 · Antifalsificación [2:15 – 2:30] · 🅹
**Slide:** "El nombre se copia."

> "¿Y si alguien crea un NFT trucho con el mismo nombre? Lo probamos: creamos una colección falsa llamada igual, 'Sello · Lucía Ferrer'." *(pestaña 4)* "Al escanearla: **Certificado NO oficial**, en rojo. **El nombre se puede copiar; el registro en la red, no.**"

## 7 · Usuarios reales [2:30 – 2:45] · 🅹
**Slide:** "Para quién es."

> "Tenemos tres usuarios claros:
> **Artistas y artesanos** — pintores, ceramistas, textiles, ilustradores — que venden en ferias, galerías e Instagram y hoy no cobran reventas.
> **Compradores y coleccionistas**, que quieren saber que lo que compran es original.
> **Galerías y ferias**, que necesitan certificar catálogos completos y dar confianza.
> [COMPLETAR SOLO SI ES CIERTO: 'Hablamos con N artistas/galerías de Mendoza y nos dijeron…'.]
> Nuestro siguiente paso es un **piloto con una feria o galería de Mendoza**: certificar su catálogo y medir cuántas reventas pasan por Sello."

## 8 · Modelo de negocio [2:45 – 3:00] · 🅰
**Slide:** "Cobramos cuando funciona."

> "El modelo es simple y está alineado con la artista: **ganamos cuando ella gana**.
> **3 dólares por certificado**, con la etiqueta QR incluida.
> **3 % en la primera venta y 1 % en cada reventa**, cobrados automáticamente en la misma transacción. Eso ya está implementado.
> Para galerías, **plan mensual de 49 dólares**, y para ferias, **199 por evento**, con un **widget** que pegan en su web para mostrar la verificación en vivo.
> Y del lado de los costos, cada operación en Hedera cuesta **una fracción de centavo de dólar**, así que el margen es real."

## 9 · Escalabilidad [3:00 – 3:15] · 🅽
**Slide:** "Escala sin romperse."

> "¿Escala? Sí, por diseño:
> **Técnicamente**, Hedera procesa miles de transacciones por segundo con fees fijos en dólares, y nuestra app **no tiene base de datos**: Hedera es la fuente de verdad, así que el server es liviano y sin estado. Hoy corre serverless.
> **Como negocio**, el modelo se replica: una colección por artista, el widget para galerías, y el mismo producto sirve para cerámica, textiles o etiquetas de vino. Arrancamos en Mendoza, después Argentina y Latinoamérica."

## 10 · Reputación técnica [3:15 – 3:25] · 🅽
**Slide:** "No nos creas: verificalo."

> "Todo lo que mostramos se puede verificar: el código es **abierto en GitHub**, el contrato inteligente es público, y cada transacción está en HashScan.
> Tenemos un **test de punta a punta contra la red real** que comprueba los montos exactos —97/3 en la primera venta, 20 y 2 HBAR de regalía en la reventa, 5 de fallback— y **19 tests unitarios**. Las claves privadas nunca llegan al navegador."

## 11 · Equipo + cierre [3:25 – 3:40] · 🅰
**Slides:** "El equipo" → cierre

> "Somos **Augustus Rufino, Nahuel Quiroga y Julia Morandini**, estudiantes de Informática. Lo que sigue: wallets reales con HashPack, pago en pesos y el piloto con galerías mendocinas.
> **Cada vez que esta obra cambie de manos, la artista cobra. Sin intermediarios, sin confiar en nadie.** Gracias."

---

## Versión corta (3:00)
Recortar: la demo opcional en vivo, la sección 10 (dejar una frase: "todo es verificable en HashScan y el código es abierto") y achicar la 9 a una frase ("sin base de datos, Hedera es la fuente de verdad; se replica por artista y por galería").

## Lo que es real y lo que es próximo paso (no mezclar en el pitch)
| Implementado hoy (testnet) | Próximo paso |
|---|---|
| NFT por obra, regalía nativa 10 % + 1 %, fallback 5 ℏ | Wallets reales (HashPack / WalletConnect) |
| Comisión 3 % en primera venta, en la misma transacción | Pago en pesos (on-ramp) |
| Historial y contador de verificaciones en HCS | Metadata en IPFS |
| Smart contract de registro oficial + detección de falsas | Multi-artista con alta autoservicio |
| Widget y badge para galerías, PDF de certificado | Planes pagos y cobro real |
| Cuentas demo custodiadas por el server | Piloto con galería o feria de Mendoza |

## Preguntas probables del jurado
Respuestas completas en **/faq**.
- **¿Y si venden por fuera de Sello?** La regalía vive en el NFT, no en nuestra web: cualquier transferencia con pago la cobra. Sin pago, Hedera cobra 5 ℏ de fallback para la artista.
- **¿Y si arrancan o copian la etiqueta?** El QR solo apunta al certificado público; el dueño real está en Hedera. Una etiqueta copiada muestra al dueño verdadero, no al vendedor.
- **¿Quién tiene las claves?** En la demo, cuentas custodiadas en testnet; lo decimos de frente. Próximo paso: wallets reales.
- **¿Por qué Hedera y no otra red?** Regalías nativas sin escribir contratos, fees fijos y muy bajos en dólares, finalidad en segundos y un log ordenado con HCS.
- **¿Qué pasa si Sello desaparece?** El NFT, las regalías y el historial siguen en Hedera y se verifican en HashScan.
- **¿Cómo consiguen los primeros usuarios?** Ferias y galerías: cada una trae decenas de artistas. Por eso el plan B2B y el widget.

## Checklist antes de salir
- [ ] `/pitch` en pantalla completa, probado con →.
- [ ] Celular con buena señal para mostrar el escaneo.
- [ ] Pestañas 2, 3 y 4 abiertas y cargadas.
- [ ] Video de respaldo de la demo grabado.
- [ ] Ensayado con cronómetro al menos una vez (objetivo 3:30).
- [ ] Formulario enviado antes de las 23:59.
