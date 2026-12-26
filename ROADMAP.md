# Roadmap Sonar — aprobado 26/12/2026

| Bloque | Entregable completo y condición de aceptación | Estado |
|---|---|---|
| B01 | Laboratorio técnico: síntesis determinista, EQ de prueba, A/B, niveles controlados, pruebas 44,1/48 kHz, compilación, prueba Web Audio/offline real | Implementación y pruebas unitarias listas; validación navegador/dispositivos pendiente |
| B02 | Academia de rangos y frecuencias: aprender, escuchar, comparar, responder, feedback de respuesta y progreso local recuperable | Pendiente |
| B03 | Identidad Playful Audio, mascota border collie sin audífonos, navegación y flujo responsive accesible | Pendiente |
| B04 | XP, rangos, monedas, evaluación diagnóstica, aprendizaje adaptativo y retención local; primera versión utilizable | Pendiente |
| B05 | EQ de boost/cut, frecuencia, Q, filtros e igualación, laboratorio; verificar diferencias perceptuales | Pendiente |
| B06 | Feedback Hunter sintetizado con corrección de frecuencia/ganancia/Q; no bucle acústico; MVP profesional | Pendiente |
| B07 | Dinámica: attack, release, threshold, ratio, GR, limitación, expansión, compensación de sonoridad | Pendiente |
| B08 | Reverb y delay: tipo, decay, pre-delay, mezcla, damping, profundidad | Pendiente |
| B09 | Estéreo, fase, polaridad y saturación con pruebas DSP | Pendiente |
| B10 | Simulador FOH: escenarios originales y evaluación de corrección | Pendiente |
| B11 | Validación integral, accesibilidad, rendimiento, offline, recuperación y pruebas físicas | Pendiente |

Evidencia B01: `npm test` (12 pruebas pasaron), `npm run build` (TypeScript y Vite correctos); prueba de navegador preparada pero no ejecutada debido a la ausencia del ejecutable Chromium. Cinco entradas de precaché verificadas en dist; CI configurado, no ejecutado en GitHub. No se considera B01 cerrado.
