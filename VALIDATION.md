# Sonar — B11: protocolo de aceptación física

Protocolo de aceptación física para 1.0.0. El PO autorizó publicación en GitHub Pages. No se recibió registro individual de F01–F15; conservar los resultados como pendientes hasta su documentación. No es un certificado de aptitud auditiva.

## Antes de escuchar

- Usar un volumen inicial bajo y ajustarlo gradualmente a un nivel cómodo. Los límites de muestras digitales no garantizan SPL seguro; no calibrar con el oído ni con exposiciones fuertes. Detener inmediatamente si aparece molestia.
- No medir o provocar acoples reales: Feedback Hunter produce señales sintéticas; Sonar no usa el micrófono.
- Se recomiendan audífonos estéreo a volumen bajo y cómodo para el entrenamiento; son preferibles para identificar cambios sutiles en condiciones controladas. Para panorama, ancho y polaridad usar audífonos estéreo o dos altavoces separados en posición razonable. El usuario puede probar con el altavoz incorporado para las modalidades no espaciales. Una salida mono y limitaciones de reproducción de graves/agudos invalidan la evaluación de esas competencias, no al usuario.
- Para cada equipo anotar modelo, sistema operativo, navegador/versión, forma de salida, orientación, resultado y observaciones. Prueba física requerida en iPhone, iPad y Mac, tanto Safari como PWA instalada donde proceda.

## Matriz de comprobación

| ID | Prueba | Criterio de aceptación |
|---|---|---|
| F01 | Abrir vía HTTPS, instalar desde Safari, volver a abrir | Icono correcto, inicio, nombre y apariencia persistentes; sin error ni zoom inesperado en controles |
| F02 | Laboratorio: abrir, reproducir, detener, alternar A/B, cambiar vista, bloquear dispositivo y regresar | Nunca se inicia audio sin confirmación/acción; una señal a la vez; detención al fondo; reanudación requiere interacción |
| F03 | Frecuencias 125, 250, 500, 800, 1000, 2000, 4000, 8000 Hz | Referencias diferenciables si el sistema reproduce el rango; sin chasquidos o cortes inesperados |
| F04 | EQ: Bell boost/cut, ganancia, Q, filtros, EQ Match | Cambios perceptibles en referencias; A/B coherentes; al modificar ajuste se exige escuchar B otra vez |
| F05 | Feedback simple/múltiple y corrección | Resonancias distinguibles; atenuación audible sin acople real; sesión evaluable |
| F06 | Dinámica: attack, release, ratio, limitador, expansor, makeup | Referencias diferenciables; cambio de ajuste no acredita escucha previa |
| F07 | Reverb/delay: tipo, decay, pre-delay, damping, wet/dry, tiempo, feedback | Cola completa; diferencias reconocibles; sin cortes ni saltos |
| F08 | Estéreo: panorama, ancho, polaridad, peine, mono, distorsión | Estéreo funcional; pérdida de energía al sumar mono; sin compensación que oculte la cancelación |
| F09 | Simulador FOH, seis familias | Se entiende el problema, se puede corregir; A conserva nivel, B refleja ajuste; diagnóstico neutral entre preguntas |
| F10 | Academia, retos, recompensas y mascota | Avance real del 80%, práctica no altera maestría, monedas/XP siguen reglas; ambas mascotas visibles y nombres personalizables |
| F11 | Completar una respuesta, cerrar, reabrir, modo avión | Recuperación de respuesta y sesión; audio y assets disponibles offline después de precache |
| F12 | Exportar respaldo, importar copia inválida y válida (con datos de prueba) | Inválida rechazada; válida reemplaza solo tras confirmación; no perder historial sin copia |
| F13 | VoiceOver y teclado, temas, orientación y zoom de página | Etiquetas comprensibles, foco visible, botones alcanzables, sin desplazamiento horizontal indebido; verificar lector real |
| F14 | 15 minutos de entrenamiento alternado | No bloqueos perceptibles recurrentes, consumo/memoria razonables, recuperación después de interrupciones |
| F15 | Historial amplio, abrir y guardar respuesta | Validación inicial puede tardar; interfaz sigue respondiendo; guardados sucesivos no recalculan resultados idénticos |

## Captura de resultados

Usar una fila por equipo/prueba y marcar PASS, FAIL, NO APLICA o PENDIENTE. No dar por aprobado un módulo espacial con salida mono ni un grave que no puede reproducir el altavoz.

| Equipo / SO / salida | ID | Resultado | Observación |
|---|---|---|---|
| iPhone | F01–F15 | PENDIENTE | |
| iPad | F01–F15 | PENDIENTE | |
| Mac | F01–F15 | PENDIENTE | |

La validación automatizada Linux/Chromium/WebKit no sustituye estos controles. Cualquier fallo de audio, recuperación, bloqueo, accesibilidad esencial o pérdida de datos impide declarar 1.0.0 final. Mantener la rama sin fusionar hasta revisar los resultados con el PO.

## Sonar 1.1 — validación física adicional (pendiente)

- V11-01: arrancar con historial real de 1.0.1, confirmar XP, monedas, lecciones, nombres y apariencia anteriores; comprobar copia de progreso.
- V11-02: saludar a ambas mascotas, celebrar una respuesta y comprobar movimiento reducido; observar accesorios alineados y legibles con temas claro/oscuro.
- V11-03: probar accesorio sin gastar, comprar y reequipar por separado; saldo correcto y bloqueos de compra; decorar estudio y reabrir offline.
- V11-04: cobrar una misión cumplida una vez; cambio local de día y semana sin penalización ni premios duplicados.
- V11-05: reproducir muestra en cada familia, tres dificultades, pausa/stop y ensayo a ciegas; respuesta habilitada tras A y B completos. Probar modos silencio, Bluetooth y retorno de segundo plano a volumen cómodo.
- V11-06: importar WAV/m4a/mp3 propio según decodificación de Safari; archivo no sale del dispositivo; reapertura sin Internet; el fragmento se conserva hasta sustituirlo o borrar datos del sitio.
- V11-07: revisar calidad auditiva real de muestras generadas, adecuación pedagógica de EQ/dinámica/espacio, diferencias profesionales perceptibles y funcionamiento en altavoces/audífonos.
- V11-08: actualizar desde 1.0.1 sin pérdida de progreso, verificar caché nueva y no mezclar versiones. No efectuar la actualización en Pages sin autorización de publicación.

### RC2 adicional — pendiente en iPhone / PWA
- V11-09: completar una lección, comprobar repaso programado y mapa; cambiar día sin duplicar recompensas ni acelerar por repetición temprana. Verificar diagnóstico sin pistas.
- V11-10: audicionar piano, guitarra eléctrica y ambas voces en los cuatro modos DSP; evaluar inteligibilidad, ruido, colas, efecto perceptual y volumen cómodo. La voz generada es en inglés; no se validó por escucha.
- V11-11: comprobar fallos simultáneos, Solo y mezcla, A invariante, cambios requieren volver a escuchar B y Stop no cuenta como escucha completa. Verificar casos fáciles/avanzados y criterio de corrección por canal.
- V11-12: importar 3–4 WAV o m4a propios desde origen común, escoger desplazamiento, revisar alineación, reabrir sin conexión, eliminar pistas y comprobar que progreso/inventario permanecen. No afirmar reproducción física ni compatibilidad de todos los formatos hasta probar.
