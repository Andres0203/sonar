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

B01 incluye un laboratorio de comprobación técnica con tono y ruido rosa/blanco, EQ paramétrica de una banda, A/B compensado por RMS, fundidos y control digital. El icono y la interfaz son provisionales; no equivale a una academia ni a la mascota final.

## Diseño aprobado — fase 02 (26/12/2026)

- Nombre Sonar; mascota border collie 3D estilizada, expresiva, sin audífonos, con nombre elegible. Evolución por habilidades; nunca enferma por inactividad.
- Playful Audio, híbrido profesional/gamificado: coral #FF7849, ámbar #FFD166, menta #36C9A3, violeta #7775E7 y grafito #19232F. Tipografías propuestas Plus Jakarta Sans, Inter y JetBrains Mono; claro/oscuro, accesible, movimiento reducido, controles táctiles. Fuente local de sistema en B01 para no depender de red. B03 entrega identidad y mascota definitivas.
- Navegación: Inicio, Academia, Laboratorio, Retos, Perfil. La lección muestra reproducción, progreso, respuestas y explicación después del intento, sin RTA que revele la respuesta.
- Progresión por habilidades y evaluación inicial opcional. Aprender → escuchar → comparar → identificar → dominar. XP (experiencia), monedas (cosmética) y maestría (resultado) son independientes; no hay vidas ni castigos por inactividad. Rangos aprendiz, explorador, técnico, ingeniero, especialista, maestro.
- Academia: fundamentos, frecuencias exactas, EQ, feedback, dinámica, reverbs y delay, estéreo/fase, saturación y problemas FOH. Frecuencias ancla y tercios de octava (incluidos 125/250/500/630/800/1000).
- Ejercicios reutilizables: identificación, A/B, ABX, ordenamiento, estimación, igualación, corrección, detección. Dificultad por separación, ganancia, fuente, referencias, parámetros y tiempo. Entrenamiento libre, diario y adaptativo, contrarreloj, exámenes y simulador profesional.
- Datos locales; algoritmo adaptativo por errores, repetición espaciada y retención. No multijugador ni IA generativa inicialmente.

## Arquitectura

React + TypeScript + Vite. UI separada del motor de ejercicios, motor DSP, progresión y adaptación. IndexedDB para historial y progreso desde B02/B04; exportación/recuperación cuando existan datos de usuario. Service worker con caché versionada, limitada a la propia aplicación. Despliegue futuro en GitHub Pages, previa autorización.

B01 usa síntesis PCM determinista y EQ biquad RBJ fuera del grafo en tiempo real; Web Audio API reproduce el búfer. AudioWorklet se reserva para procesamiento interactivo o no lineal que lo necesite (evita complejidad prematura). No se ha integrado código de Spectra: se aplicó la experiencia arquitectónica, sin asumir compatibilidad no revisada. No se usan muestras externas.

## Contrato de audio B01

- 1,5 s por ejemplo en UI; DSP acepta 0,25–4 s, frecuencias finitas 20 Hz–min(20 kHz, 0,45 × Fs), EQ ±12 dB, Q 0,25–12, semilla determinista. Pruebas a 44,1/48 kHz.
- B comparte fuente exacta con A, se procesa con EQ y se iguala RMS digital; si es necesario, ambos reducen nivel por el mismo factor. No equivale a igual sonoridad perceptual: validar con material real y método específico en B05/B07.
- Fundidos coseno 25 ms en bordes y fade de 20 ms al detener. Búfer pico máximo 0,2 FS (aprox. −14 dBFS); volumen master limitado a 0,5 (pico de muestra teórico máximo −20 dBFS para una voz). Por diseño B01 no tiene mezcla simultánea ni señales externas; se evita un limitador compresivo que cambie la dinámica de los ejercicios. Los módulos futuros necesitan protección reevaluada.
- La reproducción requiere confirmación del ajuste inicial y activación manual; detener al ocultar página o perder foco; sin reproducción automática ni uso del micrófono.
- dBFS no mide SPL y el volumen digital no garantiza seguridad física ni sonoridad; el usuario debe comenzar con nivel de dispositivo bajo. Evitar señales reales de feedback.

## Pruebas físicas B01 pendientes

En iPhone, iPad y Mac: comprobar arranque silencioso; volumen bajo; A/B de ruido y tono a 125/800/1000 Hz; comparar 0 y +6 dB; cambios rápidos A/B y stop sin chasquidos o picos; ocultar y reabrir (sin reinicio espontáneo); verificar frecuencia y nivel con interfaz o analizador externo si disponible; instalar PWA, cerrar y reabrir offline. Probar consola de depuración y reanudar después de interrupción de audio. Si algo falla, detener y corregir B01 antes de desarrollar la academia.

Ver [STATUS.md](STATUS.md) y [ROADMAP.md](ROADMAP.md).
