# Sonar

Gimnasio auditivo gamificado, para principiantes hasta profesionales de mezcla y FOH. Desarrolla criterio auditivo, precisión, velocidad y retención. PWA iPhone-first, adaptable a iPad y Mac.

## Ejecución

Requiere Node 24 y npm.
```sh
npm ci
npm test
npm run build
npm run preview
```
Abre la URL local que muestra Vite. El service worker se registra solamente en producción, en HTTPS o localhost. No se ha autorizado el despliegue público.

B01 incluye un laboratorio de comprobación técnica con tono y ruido rosa/blanco, EQ paramétrica de una banda, A/B compensado por RMS, fundidos y control digital. B03 integra la dirección Playful Audio y un border collie original sin audífonos. El logo de onda sigue provisional.

B03 añade Inicio con acceso al entrenamiento y progreso real, navegación Inicio/Academia/Laboratorio/Perfil, mascota original generada para Sonar en WebP transparente, animación ligera respetando movimiento reducido, nombre personalizable y preferencias de tema (sistema/claro/oscuro) guardadas localmente. Tipografías Plus Jakarta Sans, Inter y JetBrains Mono empaquetadas para funcionar sin red. La mascota aún tiene una sola pose; expresiones y evolución visual se mantienen pendientes. B04 añade Retos funcionales a la navegación.

B02 agrega Academia: nueve lecciones de rangos y frecuencias exactas, referencias, preguntas aleatorizadas, corrección después de intentar, umbral de dominio del 80 % y desbloqueo progresivo. El 80 % se redondea hacia arriba a aciertos completos. El progreso se guarda al responder y avanzar mediante transacciones IndexedDB; se recupera tras cerrar o recargar, incluidas las respuestas ya corregidas. La ruta permite exportar/importar JSON validado: una restauración reemplaza el estado solo con confirmación explícita. El almacén rechaza escrituras obsoletas de otra ventana. No hay servidor ni cuentas.

Los rangos se entrenan con tonos dentro de la banda, evitando los extremos de 20 Hz y 20 kHz y límites ambiguos (35–10.000 Hz); la tabla pedagógica conserva límites nominales. Los niveles exactos cubren anclas, octavas y tercios seleccionados 63–8.000 Hz. No es una prueba audiométrica y el resultado depende del equipo, entorno y audición. La academia B02 utiliza tonos puros; B05 incorpora ruido filtrado determinista. Material musical original o de mayor complejidad queda pendiente. B04 añade diagnóstico de las nueve competencias de frecuencia.

## B04 — Retos y entrenamiento adaptativo

- XP, nivel cada 250 XP, racha de días de entrenamiento, monedas y rangos por habilidades dominadas. No hay vidas, penalizaciones ni compras reales. Los rangos actuales son provisionales sobre las 44 lecciones implementadas, no una certificación profesional.
- Práctica recomendada según resultados recientes y tiempo desde el último entrenamiento. Cada opción aparece al menos una vez; el resto refuerza los errores observados. Perfil de confusiones a partir del historial detallado reciente.
- Evaluación diagnóstica opcional por competencia, sin explicaciones ni indicaciones de acierto antes del resultado final. Dominar una habilidad por diagnóstico no marca las anteriores como dominadas; la práctica no desbloquea habilidades.
- Tres fondos cosméticos canjeables con monedas, persistentes offline. La mascota conserva su pose original y animación de respuesta.
- Los resultados históricos anteriores a B04 conservan su puntuación; no se inventan datos de errores específicos. Datos locales, sin cuentas, servidor ni IA externa.

Pruebas: `npm test`, `npm run build` y `CHROMIUM_PATH=/ruta/al/chromium python tests/game_smoke.py` con preview activo.

## B05 — Ecualización auditiva (0.5.0)

Seis nuevas competencias integradas en Academia y Retos, con diagnóstico, práctica seleccionable, recompensas, feedback de respuesta y guardado local:
- Frequency Hunt: Bell realzado en 125/250/500/800/1000/2000/4000 Hz.
- Boost or Cut: signo de ganancia con frecuencia conocida.
- Gain Match: estimar +3/+6/+9/+12 dB en Bell, frecuencia y Q conocidos.
- Q Factor: distinguir Q 0,5 / 1,4 / 4 con frecuencia y realce conocidos.
- Filter Recognition: Bell, HPF, LPF, low shelf y high shelf.
- EQ Match: igualar una referencia a ciegas mediante tres parámetros discretos (250/800/2500 Hz, ±6 dB, Q 0,7/2,8). A es la referencia filtrada y B el ajuste del usuario. Se puntúa la combinación exacta; sin curva visible antes de responder. No es todavía un ecualizador continuo ni multibanda.

Aprendizaje y diagnóstico base usan nivel inicial; la práctica se adapta según los dos resultados recientes (80 % nivel medio, 90 % alto), variando magnitud de realce/atenuación, Q, frecuencia de trabajo o tipo de ruido según el ejercicio. Se mantienen todas las opciones y se refuerzan las más falladas. Las seis competencias se incorporan al historial v1 con semilla y dificultad verificadas; no se modifica puntuación ni monedas previas. En B05, Maestro exigía completar las 15 competencias disponibles; los otros umbrales no cambian.

DSP: biquads RBJ; HPF/LPF de segundo orden con Q Butterworth (12 dB/oct asintóticos), shelves con pendiente S=1; Bell conserva Q ajustable. Los pares comparten PCM original y semilla, aplican fundidos y equiparación RMS con reducción común si exceden pico. Se mantienen los límites digitales y la reproducción única por acción explícita. La escucha completa de A/B es obligatoria; cambiar un ajuste de EQ Match invalida la escucha de B. El laboratorio expone los cinco tipos de filtro. Solo se usan ruido rosa/blanco sintético y tonos anteriores, sin grabaciones externas.
La compensación es RMS digital, no LUFS ni sonoridad percibida; no certifica el oído ni SPL. La equivalencia perceptual y los niveles cómodos requieren pruebas físicas en equipos reales. B05 conserva el diseño y mascota existentes.

Pruebas: `npm test`, `npm run build`, `CHROMIUM_PATH=/ruta/al/chromium python tests/eq_smoke.py` con preview de producción activo. No hay despliegue.

## B06 — Feedback Hunter (0.6.0)

Cuatro competencias adicionales (19 en total):
- ¿Hay feedback?: ruido limpio o resonancia tonal.
- Feedback Hunt: 125, 250, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300 y 8000 Hz.
- Corrección de feedback: ajustar un Bell de recorte discreto en frecuencia, atenuación (−3/−6/−9/−12 dB) y Q (2/6/12).
- Feedback múltiple: dos resonancias simultáneas (seis pares separados) y dos bandas independientes.

La simulación mezcla una o dos sinusoides sintéticas con ruido rosa/blanco determinista durante 1,5 s. Los tonos entran con envolvente coseno suave; no hay micrófono, bucle acústico, aumento indefinido ni grabaciones externas. Las tres dificultades reducen el nivel relativo de las resonancias al ruido (−3/−9/−15 dB RMS por tono, con reparto de potencia en pares). A/B mantiene la ganancia común en ambos ejemplos: igualar RMS después del recorte enmascararía el efecto de la corrección. Se mantiene el techo digital, fundidos y una única voz mediante el motor existente. No equivale a SPL seguro ni a la dinámica de feedback real.

La corrección se evalúa por respuesta de transferencia de la cascada a 48 kHz, no por coincidencia con un preset: cada objetivo debe reducirse entre 7,5–14 dB y el máximo recorte medido a media octava de cada objetivo no debe exceder 1,5 dB (excluye vecinos dentro de media octava de otro objetivo). Los criterios son didácticos y no una prescripción para sistemas reales. Después de responder se muestran las frecuencias, reducción estimada y recorte vecino; las evaluaciones diagnósticas no revelan datos entre preguntas. Los ajustes pueden escucharse antes de confirmar; modificar un filtro obliga a escuchar B otra vez. Sin curva/RTA que revele la respuesta.

Aprendizaje, diagnóstico, práctica por errores y dificultad, XP, monedas, perfil e historial local v1 compartidos; se guarda semilla, dificultad y ajuste serializado, se regenera la evaluación al validar una copia. En B06, Maestro requería 19 competencias; umbrales restantes conservados. Los resultados previos no cambian. WebKit, iPhone/iPad/Mac, discriminación perceptual y realismo del modelo pendientes de validación física.

Pruebas B06: `npm test`, `npm run build`, `CHROMIUM_PATH=/ruta/al/chromium python tests/feedback_smoke.py` contra preview de producción. Sin despliegue.

## B07 — Dinámica auditiva (0.7.0)

Ocho competencias nuevas (27 en total):
- ¿Hay compresión?: distinguir bypass y compresión con RMS igualado.
- Threshold: −30/−20/−10 dBFS internos.
- Ratio: 2:1, 4:1, 10:1.
- Attack: 1/20/80 ms, Release: 30/120/400 ms.
- Gain Reduction: estimar 3/6/9 dB de reducción sostenida sin makeup.
- Compresor, limitador o expansor: reconocer bypass, compresor, limitador de pico de muestra y expansor descendente.
- Makeup Gain: ajustar +3/+6/+9 dB para igualar el RMS de una referencia. Umbral calibrado por búsqueda acotada al generar el ejemplo; la referencia A conserva exactamente el mismo PCM al cambiar la ganancia B.

Procesamiento determinista PCM de 2,4 s: sintetiza transitorios y pasajes suaves (portadora tonal/noise no musical) y un tono sostenido para GR. Procesador feed-forward con detector de pico de caída de 30 ms, rodilla dura, curva estática y suavizado de reducción en dB, constantes nominales de ataque/release al 63,2 % de un escalón de objetivo de ganancia (el detector afecta a la recuperación real). Limitador con ataque instantáneo de ganancia, techo de pico de muestra antes de makeup y release; no true peak, lookahead, modelado analógico ni multibanda. Expansión descendente con reducción máxima de 60 dB. Los umbrales son del motor interno antes de normalizar la salida; no son niveles reales del reproductor.

Compensación RMS digital en identificación, threshold, ratio, attack, release y clasificación de procesadores; no se compensa automáticamente en GR y Makeup Gain porque la diferencia de nivel es parte del ejercicio. Se conserva ganancia común y techo de pico 0,2 FS; en Makeup Gain se reserva margen para la ganancia máxima, evitando que cambiar B modifique el nivel de A. El límite del volumen master y fundidos anteriores siguen intactos. Métricas postrespuesta: GR máxima, pérdida RMS antes de makeup, makeup aplicado, calculadas a 48 kHz. En diagnóstico no se muestran pistas durante las preguntas. Validación perceptual y RMS frente a sonoridad percibida aún pendientes.

Historial v1, semilla/dificultad verificadas, práctica adaptativa por errores y textura/variables de fuente según ejercicio. GR sostenida conserva señal de referencia fija; su adaptación es por repetición de errores. Rangos anteriores conservados salvo Maestro, que en B07 exigía 27 competencias. No se altera la economía ni el diseño. Sin música, micrófono o backend. No se ha incorporado un laboratorio de dinámica libre continuo; los ejemplos y comparaciones están en Academia y Retos.
Pruebas: `npm test`, `npm run build`, `CHROMIUM_PATH=/ruta/al/chromium python tests/dynamics_smoke.py`. WebKit y dispositivos físicos pendientes.

## B08 — Reverb y Delay (0.8.0)

Nueve competencias nuevas (36 totales):
- Reverb o delay: señal seca, cola difusa o ecos.
- Tipo de reverb: modelos sintéticos Room, Hall y Plate con perfiles de reflexiones tempranas, densidad, pre-delay, decay y damping distintos.
- Decay: 0,4 / 1,2 / 2,4 s nominales de graves; Pre-delay: 0 / 40 / 100 ms.
- Reverb Wet/Dry y Delay Wet/Dry: 15 / 35 / 65 % wet, mezcla lineal con ruta wet normalizada al RMS de la señal seca antes de mezclar.
- Damping: bajo (15 %), medio (50 %) y alto (85 %); decaimiento nominal de agudos = decay × (1 − 0,75 × damping).
- Tiempo de delay: 80 / 180 / 320 ms; Feedback de delay: 0 / 35 / 60 %, eco inicial y hasta siete repeticiones geométricas.

DSP: convolución lineal por FFT con respuesta al impulso mono artificial y determinista. Reflexiones tempranas discretas más cola de ruido difuso con separación espectral de tres polos y envolventes exponenciales independientes; no son IR medidas ni emulación de una unidad propietaria. Decay nominal describe la envolvente (−60 dB de amplitud), no una medición RT60 de recinto. Delay de taps finitos, sin bucle de audio real. Fuente no musical de transitorios sintéticos 0,75 s, búfer A/B de igual duración 3,8 s que permite escuchar la cola completa; procesamiento acotado y fundidos, RMS del búfer completo igualado, pico ≤0,2 FS mediante reducción común. No se equipara LUFS ni sonoridad perceptual. Se mantiene el volumen seguro digital existente, sin micrófono, música externa o backend.

Aprendizaje, diagnóstico sin pistas, práctica adaptativa por errores y variación del tipo/color de fuente; intensidad wet variable según modalidad. Feedback tras respuesta con parámetros nominales de cola/mezcla/retardo. Progreso v1 validado, offline, recompensas, mascota y diseño conservados. Maestro requiere ahora las 36 competencias; no se cambia economía ni otros rangos. No hay estéreo, IR real, modulación, delay sincronizado a BPM, ni editor libre de efectos en este bloque. WebKit y escucha física/perceptual todavía requieren validación.

Pruebas: `npm test`, `npm run build`, `CHROMIUM_PATH=/ruta/al/chromium python tests/space_smoke.py` contra preview. Opcionalmente `SPACE_GROUP=0/1/2` divide la prueba en tres grupos independientes.

## B09 — Estéreo, fase, polaridad y saturación (0.9.0)

Siete competencias nuevas, 43 en total:
- Panorama: izquierda, centro, derecha; ley de potencia constante, separación variable en práctica.
- Ancho estéreo: estrecho, medio, amplio mediante Mid/Side y dos ruidos independientes.
- Polaridad relativa: normal/invertida (inversión del signo de un canal, no retardo).
- Filtro de peine: suma mono de señal directa y copia retardada 0/1/3 ms, en muestras enteras.
- Compatibilidad mono: A estéreo, B suma (L+R)/2 en ambos canales. Pérdida mínima, parcial (~3 dB) o fuerte (~10 dB) respecto al RMS estéreo; se conserva la pérdida, sin makeup.
- Tipo de distorsión: limpia, saturación tanh y recorte duro.
- Intensidad de saturación: drive bajo/medio/alto con tanh.

DSP: PCM de dos canales, duración 2 s, ruido rosa filtrado determinista y tono de prueba no musical modulado en amplitud. La distorsión usa síntesis y waveshaping a 4x y filtro FIR antes de decimar, que reduce aliasing (no garantiza eliminación). Resto de ejercicios iguala RMS conjunto de los canales (no cada canal), con fundidos y reducción común para pico de muestra <=0,2 FS por canal. Se conserva el motor de reproducción única y su límite de volumen; no son mediciones de SPL ni LUFS. B01–B08 conservan búfer mono.

Aprendizaje, diagnóstico neutral, escucha A/B completa, adaptación por errores y variaciones de señal; panorama, ancho y tipo de distorsión ajustan también separación/drive con dificultad. Progreso v1 compatible, XP, monedas, diseño y mascota conservados. Maestro requiere 43 competencias. Los ejercicios espaciales necesitan salida estéreo funcional: audífonos estéreo recomendados o dos altavoces separados; no se puede comprobar automáticamente el ruteo físico ni la percepción. No es un emulador de equipos, ni una medición de fase acústica, ni una herramienta de calibración. Pendiente escucha física y WebKit.

Pruebas: `npm test`, `npm run build`, `CHROMIUM_PATH=/ruta/al/chromium python tests/stereo_smoke.py` con preview. `STEREO_GROUP=0/1/2` divide el smoke.

## B10 — Simulador FOH (0.10.0)

Una competencia integrada (44 totales), 12 escenarios por sesión con seis familias y cobertura garantizada: coloración de EQ, resonancia tonal, compresión excesiva, exceso de delay, polaridad relativa invertida y coloración + delay simultáneos. Cada escena usa ruido filtrado original, envolventes de transitorios y semilla determinista; no emplea música comercial, micrófono, acople acústico, consola ni mezcla multipista reales.

Flujo: escuchar A (problema), elegir diagnóstico, ajustar B (Bell frecuencia/recorte/Q, ratio, envío de delay y polaridad R), comparar A/B completos y evaluar. Modificar el ajuste invalida la escucha de B; cambiar entre monitor estéreo y suma mono invalida las dos escuchas. La referencia A conserva su amplitud al modificar B; no se iguala RMS, y cada canal tiene un límite digital de pico de muestra de 0,2 FS. La monitorización mono reproduce la suma (L+R)/2 sin makeup. Todos los controles están disponibles independientemente del problema, sin indicación de la solución antes de responder.

Evaluación objetiva sobre los búferes completos de 2,4 s a 48 kHz: diagnóstico correcto, reducción del error RMS relativo a la referencia limpia >=5 dB (visualización acotada a 60 dB), residuo <=24 % del RMS de referencia (<=42 % para resonancia) y diferencia de nivel <=1,5 dB absoluta. En resonancia exige además atenuación >=9 dB y recorte vecino <=1,5 dB a media octava. No exige una coincidencia de preset. Para compresión y envío se reemplazan los parámetros de la cadena simulada, no se pretende deshacer procesamiento irreversible a partir de audio grabado. El modelo usa una referencia limpia conocida; los criterios son didácticos, no una prescripción para FOH real.

Retos ofrece evaluación diagnóstica sin pistas, práctica adaptativa por familias y dificultad en amplitud/coloración/mezcla según escena. Los resultados guardan semilla, familia, diagnóstico y ajuste exactos en el progreso v1; la validación recalcula la puntuación con referencia fija de 48 kHz. Se conservan XP, monedas, mascota y diseño; Maestro requiere 44 competencias. No hay mezclador multicanal, grabaciones de instrumentos/voces reales, evaluación de tiempo ni certificación profesional. Validación perceptual, física, WebKit y rendimiento con historial largo pendientes en B11.

Pruebas: `npm test`, `npm run build`, `CHROMIUM_PATH=/ruta/al/chromium python tests/foh_smoke.py` con preview.

## B11 — Candidata 1.0.0-rc.1

Validación y endurecimiento sin incorporar nuevas competencias ni cambiar la identidad aprobada. Historial validado en Worker, reutilizando únicamente resultados byte-idénticos ya comprobados durante la sesión y revalidando estructura y respuestas nuevas. La importación y restauración requieren confirmación; la recuperación de estado inválido permite una copia válida, con comprobación de escritura concurrente. Respaldo JSON de hasta 16 MB al importar; exportar periódicamente. No se persiste una bandera de validación que permita saltar el control en un arranque nuevo. La primera validación de un historial FOH grande puede tardar; tras ella las comprobaciones son incrementales. La aplicación conserva el esquema v1.

El DSP FOH reutiliza la fuente y la salida de compresión dentro de cada render, copiando cada rama antes de modificarla; no se alteran ni modelo ni criterios. Se agregan iconos rasterizados 180/192/512 del SVG existente, cacheados con el worker, semántica de progreso y corrección de reflujo/tamaño táctil. La CI tiene pruebas de navegador Chromium/WebKit, además del build y unitarios. WebKit de Linux no equivale a Safari en un iPhone/iPad real.

Pruebas: `npm ci`, `npm run check`, `npm test`, `npm run build`, `python tests/release_smoke.py` con preview y Playwright (opcionalmente `SONAR_BROWSER=webkit`), `node --import tsx scripts/benchmark-history.ts 24` para 288 respuestas FOH únicas. Consultar [VALIDATION.md](VALIDATION.md) para aceptación física. No se considera Sonar 1.0.0 final ni se autoriza merge/despliegue hasta aceptación física del PO.

## Diseño aprobado — fase 02 (26/12/2026)

- Nombre Sonar; originalmente una mascota border collie 3D estilizada, expresiva, sin audífonos. RC2 adopta dos mascotas basadas en las perritas del PO, con nombres independientes. Evolución por habilidades; nunca enferma por inactividad.
- Playful Audio, híbrido profesional/gamificado: coral #FF7849, ámbar #FFD166, menta #36C9A3, violeta #7775E7 y grafito #19232F. Tipografías propuestas Plus Jakarta Sans, Inter y JetBrains Mono; claro/oscuro, accesible, movimiento reducido, controles táctiles. Fuente local de sistema en B01 para no depender de red. B03 entrega identidad y mascota definitivas.
- Navegación: Inicio, Academia, Laboratorio, Retos, Perfil. La lección muestra reproducción, progreso, respuestas y explicación después del intento, sin RTA que revele la respuesta.
- Progresión por habilidades y evaluación inicial opcional. Aprender → escuchar → comparar → identificar → dominar. XP (experiencia), monedas (cosmética) y maestría (resultado) son independientes; no hay vidas ni castigos por inactividad. Rangos aprendiz, explorador, técnico, ingeniero, especialista, maestro.
- Academia: fundamentos, frecuencias exactas, EQ, feedback, dinámica, reverbs y delay, estéreo/fase, saturación y problemas FOH. Frecuencias ancla y tercios de octava (incluidos 125/250/500/630/800/1000).
- Ejercicios reutilizables: identificación, A/B, ABX, ordenamiento, estimación, igualación, corrección, detección. Dificultad por separación, ganancia, fuente, referencias, parámetros y tiempo. Entrenamiento libre, diario y adaptativo, contrarreloj, exámenes y simulador profesional.
- Datos locales; algoritmo adaptativo por errores, repetición espaciada y retención. No multijugador ni IA generativa inicialmente.

## Arquitectura

React + TypeScript + Vite. UI separada del motor de ejercicios, motor DSP, progresión y adaptación. IndexedDB para historial y progreso de Academia desde B02 (esquema v1 y respaldo JSON); adaptación desde B04. Service worker con caché versionada, limitada a la propia aplicación. Despliegue futuro en GitHub Pages, previa autorización.

B01 usa síntesis PCM determinista y EQ biquad RBJ fuera del grafo en tiempo real; Web Audio API reproduce el búfer. AudioWorklet se reserva para procesamiento interactivo o no lineal que lo necesite (evita complejidad prematura). No se ha integrado código de Spectra: se aplicó la experiencia arquitectónica, sin asumir compatibilidad no revisada. No se usan muestras externas.

## Contrato de audio B01

- 1,5 s por ejemplo en UI; DSP acepta 0,25–4 s, frecuencias finitas 20 Hz–min(20 kHz, 0,45 × Fs), EQ ±12 dB, Q 0,25–12, semilla determinista. Pruebas a 44,1/48 kHz.
- B comparte fuente exacta con A, se procesa con EQ y se iguala RMS digital; si es necesario, ambos reducen nivel por el mismo factor. No equivale a igual sonoridad perceptual: la validación auditiva física y con material real sigue pendiente.
- Fundidos coseno 25 ms en bordes y fade de 20 ms al detener. Búfer pico máximo 0,2 FS (aprox. −14 dBFS); volumen master limitado a 0,5 (pico de muestra teórico máximo −20 dBFS para una voz). Por diseño B01 no tiene mezcla simultánea ni señales externas; se evita un limitador compresivo que cambie la dinámica de los ejercicios. Los módulos futuros necesitan protección reevaluada.
- La reproducción requiere confirmación del ajuste inicial y activación manual; detener al ocultar página o perder foco; sin reproducción automática ni uso del micrófono.
- dBFS no mide SPL y el volumen digital no garantiza seguridad física ni sonoridad; el usuario debe comenzar con nivel de dispositivo bajo. Evitar señales reales de feedback.

## Pruebas físicas B01 pendientes

En iPhone, iPad y Mac: comprobar arranque silencioso; volumen bajo; A/B de ruido y tono a 125/800/1000 Hz; comparar 0 y +6 dB; cambios rápidos A/B y stop sin chasquidos o picos; ocultar y reabrir (sin reinicio espontáneo); verificar frecuencia y nivel con interfaz o analizador externo si disponible; instalar PWA, cerrar y reabrir offline. Probar consola de depuración y reanudar después de interrupción de audio. Si algo falla, detener y corregir B01 antes de desarrollar la academia.

## Pruebas B02

```sh
npm test
npm run build
# Con Chromium y Playwright Python instalados, en otra terminal tras iniciar preview:
CHROMIUM_PATH=/ruta/al/chromium python tests/browser_smoke.py
CHROMIUM_PATH=/ruta/al/chromium python tests/academy_smoke.py
```

Los scripts de navegador prueban el build en http://127.0.0.1:4173 (iniciar preview en ese puerto). La prueba B02 usa datos locales de prueba, introduce un error intencional, recarga en offline, recupera el progreso, verifica desbloqueo al superar 7/8 y exporta/importa copia de seguridad. Pruebas físicas de iOS/macOS y WebKit aún pendientes. B02 no se considera certificado para uso auditivo hasta esa validación.

Ver [STATUS.md](STATUS.md) y [ROADMAP.md](ROADMAP.md).


## RC2 — identidad y preparación de GitHub Pages

Las dos border collies de la referencia del PO se representan mediante una ilustración original transparente, sin audífonos, con nombres independientes y compatibilidad con las preferencias v1. No se incluye la fotografía original en el repositorio. Para el entrenamiento se recomiendan audífonos estéreo a nivel cómodo, no obligatorio; altavoces estéreo adecuados son una alternativa. El DSP, las 44 competencias y la economía se conservan.

La versión final se publicará en GitHub Pages, no en el Site privado. El flujo `pages.yml` es manual, exige `main`, versión estable sin sufijo y confirmación de aceptación física F01–F15; configurar Settings → Pages → Source → GitHub Actions tras aprobación y verificar el URL devuelto. La CI verifica también el prefijo `/sonar/`. No se activa publicación automática de RC. GitHub Pages en este repositorio público será accesible públicamente; el progreso local no se traslada de origen automáticamente, exportar/importar su copia validada desde Academia.


## 1.0.0 — publicación autorizada

Sasha (negra y blanca) y Nieve (blanca merle) son las mascotas oficiales y nombres predeterminados, editables localmente. El icono iOS/PWA muestra ambas mascotas. El PO autorizó avanzar a GitHub Pages el 26/12/2026; se conserva la RC privada como respaldo. La publicación no implica certificación audiométrica ni registro de cada resultado físico: conservar protocolo F01–F15 y documentar hallazgos reales. El flujo de Pages se dispara una vez con el commit de integración `[release 1.0.0]` en main, o manualmente con confirmación de publicación de versión estable. Configurar Pages Source: GitHub Actions. Para migrar el progreso del sitio privado, exportar e importar copia validada.

### Candidata 1.1: Sasha y Nieve

Perfil → Vestidor y estudio: prueba accesorios, compra con monedas de entrenamiento y equipa cada mascota por separado. Personaliza el espacio común. Retos → Misiones: recompensas opcionales por practicar, sin penalizar los descansos. Laboratorio → Práctica con grabaciones: compara A/B en modo guiado o ciego, con tres dificultades y cuatro familias DSP. Hay tres muestras instrumentales generadas originalmente para Sonar y una mezcla de ellas; para voz o material real propio/autorizado, importa un archivo mono/estéreo de hasta 15 MB y 120 s. El fragmento de hasta 2,4 s se guarda localmente y no se incluye en las copias de progreso. No se altera la Academia ni su maestría. Sin merge ni despliegue de esta candidata.

**RC2:** Retos incluye un plan personalizado de repasos (1, 3, 7, 14 y 30 días, con reinicio por errores), mapa por familia y detalle de confusiones. Laboratorio incorpora muestras generadas de piano, guitarra eléctrica y voz hablada masculina/femenina en inglés. FOH multipista permite diagnosticar y corregir varios canales con EQ, ratio de compresión y envío de delay. Requiere escuchar ambas mezclas completas; el algoritmo evalúa el error residual por canal respecto a una referencia limpia. Importa 3–4 pistas propias sincronizadas, hasta 6 s a partir de un inicio común (calibración de nivel por canal; mono), o usa los canales generados. Todo permanece local; la importación de audio no forma parte de la copia de progreso. La puntuación libre no cambia la maestría de las 44 competencias.
