# Decisiones materiales

| ID | Decisión | Estado |
|---|---|---|
| D001 | Sonar, border collie sin audífonos, principiante→profesional, híbrido Playful Audio | Aprobada |
| D002 | PWA local-first, React/TS, Web Audio, IndexedDB, service worker, sin IA obligatoria; B01–B11 | Aprobada |
| D003 | ADF-Lite candidate 1150535e con controles Standard DSP | Aprobada |
| D004 | B01 usa PCM preprocesado, no AudioWorklet aún; volumen acotado y una voz a la vez | Decisión técnica reversible; reevaluar antes de módulos interactivos |
| D005 | RMS digital igualado, no sonoridad perceptual certificada; controles de salida no sustituyen SPL | Restricción técnica |
| D006 | Git local y checkpoint histórico; el PO autorizó repositorio público, no despliegue de la aplicación | Contingencia |
| D007 | Academia B02: progresión con umbral del 80 %, preguntas balanceadas, tonos puros y almacenamiento transaccional con respaldo validado | Implementación dentro de alcance; validar en dispositivo |
| D008 | B02 se prepara en rama separada mientras quedan pendiente validación física; no se integra automáticamente | Contingencia temporal |
| D009 | B04: XP por acierto (10), cadena de cinco (25), sesión perfecta (50), primera sesión diaria (30) y primer dominio (150); nivel cada 250 XP; rangos provisionales por dominio, no por acumulación de XP. Monedas cosméticas, sin compras reales ni penalización por inactividad | Ajustable, dentro del alcance aprobado |
| D010 | B04: recomendación local por precisión reciente y tiempo desde última sesión; práctica conserva cobertura y dedica parte de preguntas a errores. Diagnóstico por competencia sin pistas durante la sesión; no otorga dominio a competencias omitidas. Práctica no reemplaza una evaluación | Implementado, validar utilidad pedagógica con usuarios |
| D011 | B04 conserva formato v1 de progreso y admite backups anteriores; los resultados antiguos no permiten reconstruir el detalle de errores ni cadenas de respuestas | Compatibilidad deliberada |
| D012 | B05 seis modalidades integradas en la Academia y Retos; EQ Match de una banda con tres controles discretos y combinación exacta, sin curva visible antes de responder. Fuente sintética determinista. RMS digital, no equivalencia perceptual | Implementado; pendiente validación física |
| D013 | B05 práctica adaptativa con niveles inicial/medio/alto a partir de dos sesiones (80/90 %), historial v1 compatible. Maestro exige las 15 competencias disponibles, otros umbrales se conservan | Ajustable; no certifica competencia profesional |
| D014 | B06 feedback simulado con ruido y sinusoides acotadas, entrada suave y ganancia común A/B; no hay bucle acústico ni micrófono. Cuatro competencias, correcciones discretas de una y dos bandas | Implementado; pendiente validación física |
| D015 | Corrección evaluada por transferencia a 48 kHz: 7,5–14 dB en cada objetivo, recorte vecino ≤1,5 dB a media octava, no coincidencia de preset. Criterio didáctico, no prescripción de FOH. Maestro actualizado a 19 competencias | Ajustable con evaluación pedagógica |
| D016 | B07 ocho competencias; DSP de rodilla dura, detector de pico y ganancia suavizada, limitador de pico de muestra (no true peak) y expansor descendente; síntesis no musical. RMS igualado salvo GR y Makeup Gain; referencia A invariante al cambiar B | Implementado; validación perceptual/física pendiente |
| D017 | Makeup Gain usa umbral calibrado para 3/6/9 dB de pérdida RMS y selección discreta; métricas postrespuesta a 48 kHz. Maestro exige 27 competencias | Ajustable; no certificación profesional |
| D018 | B08 nueve competencias; reverberación mono por IR artificial con reflexiones tempranas, cola difusa y envolventes por bandas, delay de ocho taps finitos; pre-delay y decay nominales, mezcla lineal con wet normalizado, A/B RMS igualado. Sin IR real, estéreo o bucle acústico | Implementado; pendiente validación física/perceptual |
| D019 | B08 fuente de transitorios sintéticos, ventana fija 3,8 s para todas las modalidades, diagnóstico sin datos antes de responder; Maestro exige 36 competencias | Ajustable según validación pedagógica |
| D020 | B09 siete competencias; PCM estéreo, panorama de potencia constante, M/S, inversión relativa, filtro de peine y suma (L+R)/2 sin igualar la pérdida; saturación tanh/recorte duro con sobremuestreo 4x y FIR. RMS conjunto salvo compatibilidad mono | Implementado; requiere salida estéreo funcional y validación perceptual |
| D021 | B09 ventana fija 2 s, fuentes sintéticas no musicales; diagnóstico sin pistas, Maestro exige 43 competencias. No se modifica la economía ni progreso histórico | Ajustable según validación pedagógica |
| D022 | B10 simulador FOH con seis familias y 12 escenarios/sesión; diagnóstico más ajuste de Bell, ratio, envío y polaridad, comparación A/B y monitor estéreo/mono. Fuentes sintéticas no musicales, A invariante, sin igualación RMS ni acople real | Implementado; validación perceptual/física pendiente |
| D023 | B10 evaluación por error PCM relativo al objetivo limpio a 48 kHz (>=5 dB mejora, <=24% residual o <=42% resonancia, diferencia RMS <=1,5 dB y protección vecina para resonancia). Diagnóstico correcto requerido. Maestro exige 44 competencias | Criterios pedagógicos ajustables, no certificación profesional |
| D024 | B11 validación de historial v1 en Worker, cache incremental no persistente de resultados idénticos; validación de estructura y nuevos resultados; restauración explícita, control de concurrencia; iconos PWA raster del SVG existente y accesibilidad de reflujo | Candidata; validación física pendiente |
| D025 | Versión 1.0.0-rc.1, no final: CI de navegador Chromium/WebKit y protocolo F01–F15; sin merge ni despliegue hasta aceptación del PO | Condición de cierre ADF-Lite / DSP Standard |

| D026 | RC2: dos mascotas basadas en referencia del PO, sin audífonos; nombres editables independientes, preferencias v1 compatibles. Audífonos estéreo recomendados para entrenar, altavoces estéreo válidos. | Autorizado por el PO |
| D027 | Destino de 1.0.0 estable: GitHub Pages; flujo manual en main tras aceptación física. RC se mantiene privada, sin publicación pública automática. | Autorizado por el PO; aceptación física pendiente |

| D028 | El PO autorizó publicar 1.0.0 en GitHub Pages y nombrar mascotas Sasha (negra y blanca) y Nieve (blanca merle); iconos Home Screen con ambas. | Autorizado; resultados físicos individuales no documentados |
