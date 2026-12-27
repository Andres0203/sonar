# Roadmap Sonar — aprobado 26/12/2026

| Bloque | Entregable completo y condición de aceptación | Estado |
|---|---|---|
| B01 | Laboratorio técnico: síntesis determinista, EQ de prueba, A/B, niveles controlados, pruebas 44,1/48 kHz, compilación, prueba Web Audio/offline real | Implementación y Chromium smoke correctos; WebKit/dispositivos pendientes |
| B02 | Academia de rangos y frecuencias: aprender, escuchar, comparar, responder, feedback de respuesta y progreso local recuperable | Implementado en rama separada; unitarios y Chromium correctos, pendiente validación física |
| B03 | Identidad Playful Audio, mascota border collie sin audífonos, navegación y flujo responsive accesible | Primera integración funcional; expresiones, diseño final y validación física pendientes |
| B04 | XP, rangos, monedas, evaluación diagnóstica, aprendizaje adaptativo y retención local; primera versión utilizable | Implementado en rama B04; validación física pendiente |
| B05 | EQ de boost/cut, frecuencia, Q, filtros e igualación, laboratorio; verificar diferencias perceptuales | Implementación candidata; pendiente validación física/perceptual |
| B06 | Feedback Hunter sintetizado con corrección de frecuencia/ganancia/Q; no bucle acústico; MVP profesional | Implementación candidata; pendiente validación física/perceptual |
| B07 | Dinámica: attack, release, threshold, ratio, GR, limitación, expansión, compensación de sonoridad | Implementación candidata; validación física/perceptual pendiente |
| B08 | Reverb y delay: tipo, decay, pre-delay, mezcla, damping, profundidad | Implementación candidata; validación física/perceptual pendiente |
| B09 | Estéreo, fase, polaridad y saturación con pruebas DSP | Implementación candidata; validación física/perceptual pendiente |
| B10 | Simulador FOH: escenarios originales y evaluación de corrección | Implementación candidata; validación física/perceptual pendiente |
| B11 | Validación integral, accesibilidad, rendimiento, offline, recuperación y pruebas físicas | Candidata técnica 1.0.0-rc.1; aceptación física/perceptual pendiente |

Evidencia B01: `npm test` (12 pruebas pasaron), `npm run build` (TypeScript y Vite correctos); Chromium smoke PASS tras corregir fallo de recarga offline; cinco entradas de precaché verificadas en dist; WebKit y dispositivos físicos pendientes; CI ejecutado correctamente en GitHub. No se considera B01 cerrado.

Evidencia B02: nueve lecciones y 15 pruebas unitarias totales; smoke B02 en Chromium válido (escucha obligatoria, 7/8, recuperación de sesión offline, copia JSON y desbloqueo), build correcto. B01 regresión E2E correcta.

B03: 16 pruebas unitarias totales, build correcto; smoke identidad Chromium correcto con restauración de tema/nombre/mascota offline. Navegación Retos aplazada a funcionalidad real; no se presentan pantallas ficticias.

Regresión del laboratorio B01 y Academia B02: ambos smoke en Chromium pasaron sobre B03.

CI feature/b03-playful-audio: PASS (https://github.com/Andres0203/sonar/actions/runs/51954213264), revisión 6a85a7d. No sustituye la validación física/WebKit.

B04: 21 pruebas unitarias totales y build correcto; práctica adaptativa, diagnóstico por competencia, recompensas cosméticas y recuperación local. La escala de rangos es provisional para las nueve lecciones actuales; no certifica capacidades profesionales.

Regresión B04: cuatro smoke Chromium PASS (laboratorio, academia, identidad, gamificación); recuperación offline de sesión y cosmética verificada. CI remoto PASS: [B04](https://github.com/Andres0203/sonar/actions/runs/51955144890).

B05 (0.5.0): 28/28 pruebas unitarias, TypeScript/Vite correctos. DSP 44,1/48 kHz, cinco filtros, estabilidad, RMS, pico/fundidos y reconstrucción determinista. Cinco smoke Chromium PASS incluyendo seis modalidades, gate A/B, ajuste y diagnóstico sin pistas y recuperación offline; CI remoto PASS: [B05](https://github.com/Andres0203/sonar/actions/runs/51986726576). Sin validación perceptual/física, sin merge ni despliegue.

B06 (0.6.0): 34 pruebas unitarias superadas y build correcto. DSP 44,1/48 kHz con resonancias finitas y nivel acotado, evaluación por transferencia, cuatro modalidades de escucha/corrección, seis smoke Chromium PASS. CI remoto PASS: [B06](https://github.com/Andres0203/sonar/actions/runs/51987473442). Validación física/perceptual pendiente; sin merge ni despliegue.

B07 (0.7.0): 44/44 pruebas unitarias, build TypeScript/Vite correcto; DSP 44,1/48 kHz (transferencia, tiempos, pico, GR, makeup calibrado, RMS y referencia A invariante). Siete smoke Chromium PASS, ocho nuevas modalidades y recuperación offline; CI remoto PASS: [B07](https://github.com/Andres0203/sonar/actions/runs/51988461180). Pendiente validación perceptual/física, sin merge ni despliegue.

B08 (0.8.0): 52/52 pruebas unitarias, build correcto; DSP 44,1/48 kHz (convolución, pre-delay, decay nominal, damping espectral, taps, RMS, pico y determinismo). Ocho bloques smoke Chromium PASS (B08 en tres grupos): nueve modos, escucha completa, diagnóstico, aprendizaje y offline. CI remoto PASS: [B08](https://github.com/Andres0203/sonar/actions/runs/51989668137); pendiente validación física/perceptual y WebKit; sin merge ni despliegue.

B09 (0.9.0): 61/61 pruebas unitarias y build correcto; DSP 44,1/48 kHz, pan, M/S, polaridad, comb, suma mono, saturación, RMS y pico. Nueve bloques smoke Chromium PASS (13 ejecuciones; B08 y B09 en tres grupos cada uno): siete modos, gate A/B, diagnóstico, aprendizaje y offline. CI remoto PASS: [B09](https://github.com/Andres0203/sonar/actions/runs/52005119148); pendiente validación física/perceptual y WebKit; sin merge ni despliegue.

B10 (0.10.0): 65/65 pruebas unitarias y build correcto. DSP 44,1/48 kHz, A invariante, límites de pico, suma mono, evaluación PCM (alternativas válidas, rechazo de correcciones insuficientes), seis familias, persistencia y adaptación. Diez bloques smoke Chromium PASS (14 ejecuciones finales, B08/B09 en tres grupos cada uno); B10 comprobado tras corregir espera del guion de prueba. CI remoto PASS: [B10](https://github.com/Andres0203/sonar/actions/runs/52006515426); pendiente validación física/perceptual y WebKit; sin merge ni despliegue.

B11 (1.0.0-rc.1): npm ci, check, 68/68 pruebas y build correctos. 15 ejecuciones smoke Chromium PASS (B08/B09 en tres grupos), 40 combinaciones responsive/tema/vista, recuperación de copia, conflicto de escritura y worker offline. FOH 108 ajustes idénticos a B10 en ambos muestreos; benchmark de 288 respuestas: 11.892 ms fría / 1,10 ms incremental. WebKit local bloqueado por bibliotecas de sistema; CI matrix verifica Chromium/WebKit en runner con dependencias. Pendiente resultado CI remoto y aceptación física/perceptual F01–F15 en VALIDATION.md, sin merge ni despliegue.

**RC2 / fase 04:** dúo basado en las border collies reales del PO, nombres independientes, recomendación de audífonos estéreo a volumen cómodo. Preparar GitHub Pages para versión final tras F01–F15; mantener RC privada y sin merge.

**1.0.0:** publicación en Pages autorizada por el PO. Verificar CI, instalación y resultado HTTPS; registrar resultados físicos específicos cuando el PO los aporte.

**Hotfix 1.0.1:** corregir activación/diagnóstico de sonido y permitir tono de prueba antes de confirmar nivel; mantener DSP y progreso. Validar PCM post-master en navegador, interrupción, timeout, reintento y stop. Pendiente CI remoto, integración y comprobación física iPhone.

## 1.1 — actualización de experiencia (rama de trabajo, no integrada)

| Bloque | Alcance |
|---|---|
| B12 | Sasha y Nieve individuales, estados/animaciones 2D, saludo táctil y movimiento reducido |
| B13 | Monedas existentes, catálogo, compras validadas e inventario individual |
| B14 | Estudio personalizable por objetos y vista previa sin gasto |
| B15 | Misiones diarias/semanales opcionales con recompensas únicas verificadas contra historial |
| B16 | Pistas pedagógicas de escucha contextualizadas sin revelar respuestas del diagnóstico |
| B17 | Práctica libre guiada/a ciegas con material generado y audio propio, comparación RMS digital y DSP acotado |

Candidata 1.1.0-rc.1 sobre 1.0.1; sin merge ni despliegue. La práctica libre tiene tres dificultades independientes y no modifica las 44 competencias ni su adaptación. Validación física de los cambios en VALIDATION.md antes de aprobar una versión estable.

### Ampliación RC2 autorizada
- B18: repaso espaciado, mapa de habilidades, plan personalizado y detalle de errores.
- B19: banco de muestras instrumentales y voz hablada (material generado original, importación propia ya disponible).
- B20: simulación FOH multipista de canales independientes, corrección EQ/ratio/envío, evaluación objetiva por señal, solo, mezcla completa e importación alineada por punto de inicio. Las pistas generadas no son una grabación conjunta; para mezclas reales, usar stems propios/autorizados. Validación perceptual y física pendiente.

**1.2.0 (27/12/2026):** el PO autoriza integrar B12–B20 y publicar la versión estable bajo la misma URL. Corrección de reflujo del selector de fuentes en WebKit; verificación de CI antes de integrar, despliegue Pages y comprobación de versión servida. Se mantienen las limitaciones perceptuales y el checklist físico.
