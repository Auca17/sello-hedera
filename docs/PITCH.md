# Guion del pitch · Sello (3 minutos)

> Abrir **https://sello-hedera.vercel.app/pitch** en pantalla completa (tecla **F**), avanzar con **→**.
> Tener abiertas en otras pestañas: `/artista`, `/obra/0.0.11655320/10` y HashScan de la reventa de Zonda: https://hashscan.io/testnet/transaction/0.0.11655314@1795913123.266026981
> Tiempos aproximados entre corchetes. Total: ~3:00.

---

## 1 · Portada [0:00 – 0:10]
**Diapositiva:** "Sello."

> "Hola, somos [EQUIPO]. Esto es **Sello**: certificados vivos para obras de arte. Cada vez que tu obra cambia de manos, cobrás."

## 2 · Problema [0:10 – 0:35]
**Diapositiva:** "El arte se revende."

> "En Mendoza hay cientos de artistas que venden en ferias y galerías: pintura, cerámica, textiles. Tienen tres problemas.
> Uno: **las falsificaciones**. El comprador no tiene cómo saber si la obra es original.
> Dos: cuando la obra **se revende**, a veces al doble, la artista **no cobra nada**. El derecho de participación existe en papel, pero en la práctica nadie lo cobra.
> Tres: el certificado en papel **se pierde y se falsifica**."

## 3 · Solución [0:35 – 0:55]
**Diapositiva:** "Tres pasos. Sin confiar en nadie."

> "Con Sello, la artista certifica su obra y se crea un NFT en Hedera. Pega una etiqueta QR atrás del cuadro. Y desde ahí, **cada reventa le paga a la artista automáticamente**. No lo garantizamos nosotros: lo garantiza la red."

## 4 · Demo en vivo [0:55 – 1:50]  ← el momento clave
**Diapositiva:** "Escaneá con tu celular." (QR grande)

> "Escaneen el QR con el celular." *(esperar 3 segundos)*
> "Esta es **Zonda**, de Lucía Ferrer. **Obra original certificada**, **colección oficial** registrada en un contrato inteligente, y abajo está toda su historia: la certificó la artista, la compró Galería Andes por 40 HBAR, y se la revendió a Martín por 90.
> Y acá está la clave: **la artista ya cobró 9 HBAR de regalía** por esa reventa. Nadie le tuvo que pagar a mano."

*(Si hay tiempo y la conexión anda: pestaña `/artista` → certificar una obra en vivo → mostrar el certificado nuevo. Si no, saltear.)*

> *(pestaña HashScan)* "Y esto no es nuestra base de datos: es la transacción en Hedera. En **una sola transacción** el comprador paga, el NFT cambia de dueño y Hedera le separa el 10 % a la artista."

## 5 · Cómo usa Hedera [1:50 – 2:10]
**Diapositiva:** "La red hace el trabajo pesado."

> "Usamos **Hedera Token Service** para los NFTs con **regalía nativa**: no tuvimos que escribir un contrato para cobrar regalías, lo hace la red. Si alguien intenta pasarla sin pagar, Hedera igual le cobra 5 HBAR para la artista.
> **Consensus Service** guarda el historial inmutable. Un **smart contract** registra las colecciones oficiales. Y la **Mirror Node** permite que cualquiera verifique gratis."

## 6 · Antifalsificación [2:10 – 2:25]
**Diapositiva:** "El nombre se copia."

> "¿Y si alguien crea un NFT trucho con el mismo nombre? Lo hicimos. Mismo nombre, 'Sello · Lucía Ferrer'. Al escanearlo: **Certificado NO oficial**, en rojo. El nombre se copia; el registro on-chain no."

## 7 · Tracción [2:25 – 2:35]
**Diapositiva:** "Esto ya pasó. En Hedera."

> "Todo esto está corriendo hoy en testnet: [leer los números de la pantalla] obras certificadas, reventas y regalías pagadas, todo verificable."

## 8 · Modelo de negocio [2:35 – 2:50]
**Diapositiva:** "Cobramos cuando funciona."

> "El modelo: 3 dólares por certificado, 3 % en la primera venta y 1 % en cada reventa, automático en la misma transacción. Y para galerías y ferias, planes mensuales con un **widget** que pegan en su web. Cada transacción en Hedera nos cuesta una fracción de centavo, así que el margen es real."

## 9 · Próximos pasos + cierre [2:50 – 3:00]
**Diapositivas:** "Esto recién empieza." → cierre

> "Lo que sigue: wallets reales con HashPack, pago en pesos y alianzas con galerías y ferias de Mendoza.
> **Cada vez que esta obra cambie de manos, la artista cobra. Sin intermediarios, sin confiar en nadie.** Gracias."

---

## Preguntas probables del jurado (respuestas cortas)
Las respuestas completas están en **/faq**.

- **¿Y si venden por fuera de Sello?** La regalía está en el NFT, no en nuestra web: cualquier transferencia con pago la cobra. Sin pago, Hedera cobra 5 ℏ de fallback.
- **¿Y si arrancan la etiqueta?** El QR solo apunta al certificado público; el dueño real está en Hedera. Una etiqueta copiada muestra al dueño verdadero.
- **¿Quién tiene las claves?** En la demo, cuentas custodiadas en testnet. El próximo paso son wallets reales (HashPack / WalletConnect). Lo decimos de frente.
- **¿Por qué Hedera?** Regalías nativas sin contrato, fees fijos y bajísimos en dólares, finalidad en segundos y un log ordenado (HCS).
- **¿Qué pasa si Sello desaparece?** El NFT, las regalías y el historial siguen en Hedera; se verifican en HashScan.

## Checklist antes de salir
- [ ] `/pitch` abierto en pantalla completa, probado con →.
- [ ] Celular con buena señal para mostrar el escaneo.
- [ ] Pestañas: `/obra/0.0.11655320/10`, `/obra/0.0.11655686/1` (falsa), HashScan de la reventa.
- [ ] Video de respaldo grabado por si falla la conexión.
- [ ] Formulario enviado antes de las 23:59.
