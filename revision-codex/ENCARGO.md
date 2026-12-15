# Encargo para Codex: revisar anuncios de Meta y CRM antes de publicar

Modo SOLO LECTURA. No modifiques archivos, no hagas llamadas a Meta, Supabase, Stripe ni Telegram, no publiques nada.
Escribe el informe en español, claro y breve, y devuélvelo por la salida estándar (lo guarda quien te llama).

## Contexto
Wonkru Training Box es un box de cross training en Utebo (Zaragoza). Vamos a lanzar anuncios de Meta (Facebook/Instagram) del
"Reto Wonkru 12" con ~5 €/día durante 14 días (anuncios 1 y 2 activos; 3 y 4 de reserva). Los anuncios se publicarán cuando
el WhatsApp del box (número +34 747 01 71 05, Cloud API, agentes de IA) esté listo.

Destino actual de los anuncios: `programa.html` (este repo) con formulario + chat de IA (función `agente-ventas`, no incluida:
ya revisada aparte). Enlace: `https://wonkrutrainingbox.es/programa.html?utm_source=meta&utm_medium=paid_social&utm_campaign=reto12&utm_content=<valor>`.
Puede que el destino cambie a WhatsApp (anuncio click-to-WhatsApp al 747). Valora las dos opciones.

## Qué revisar
1. **Anuncios** (`revision-codex/anuncios/`: 4 anuncios en feed 1080x1350 y stories 1080x1920 + `textos-anuncios.md`).
   - Ortografía, legibilidad en móvil, zonas seguras de stories (14 % arriba y 20 % abajo libres), coherencia imagen-texto-titular.
   - Normas de publicidad de Meta: atributos personales ("¿te sientes gordo?"), antes/después, promesas de salud o peso, imágenes generadas con IA (¿hace falta etiqueta?), categoría especial no aplica.
   - Que el texto encaje con lo que de verdad se vende (ver "Datos confirmados") y con lo que dice la página de destino.
   - Si el destino pasa a WhatsApp: qué textos hay que cambiar ("pregúntanos por el chat de la web").
2. **Página de destino** `programa.html`: que el formulario y el chat funcionen, UTM → `anuncio_origen`, píxel de Meta (evento Lead solo tras confirmar), privacidad/aviso de IA, móvil, que no haya precio ni "empiezas cuando quieras".
3. **CRM**: panel privado `panel/index.html` (este repo) + función `revision-codex/funciones/panel-crm/index.ts`; y el agente de WhatsApp `revision-codex/funciones/agente-whatsapp/index.ts` (enrutador Reto/Box, fichas en `leads`, citas, avisos a Javi).
   - Que un lead que entra por el anuncio (web o WhatsApp) quede bien guardado, con origen, línea Reto/Box, estado y cita; que el panel lo muestre; que nada se pierda o se duplique.
   - Fallos que impidan publicar mañana. Ya se auditó a fondo la seguridad el 12/12 y el 15/12: céntrate en lo que rompe el flujo anuncio → lead → cita.

## Datos confirmados (no los cambies, compáralos)
- Reto Wonkru 12: 12 semanas, 3 días/semana en clases existentes de Tone o cross training, plaza fija en horario acordado (no clases ilimitadas). Seguimiento durante las 12 semanas. Nutrición con Mery Real Fit: 3 sesiones (inicial con plan, revisión semana 6, final). Primer paso: valoración de 45 min en el box (no es clase), reserva 30 € (se descuenta, se devuelve si cancela con 24 h). Precio 149 €/mes o 399 € las 12 semanas: NO sale ni en anuncios ni en la página (norma: precio solo tras entender el problema del cliente).
- Tarifas del box: 8 clases 64 €, 12 clases 84 €, ilimitada 100 €, bono 10 clases 80 €, bono 20 clases 140 €, pase de día 10 €.
- Huecos de valoración: L-V 11:30; M, X y J 20:30; V 18:15. Cerrado 24 y 31 de diciembre.

## Normas de Javi
- Decir siempre "cross training", nunca la marca registrada.
- No prometer resultados (kilos, tallas, plazos). Sin consejos médicos ni de dieta.
- No decir "empiezas cuando quieras" (quiere que haya prisa por apuntarse). No "programación individual en la app", no "medición", no "revisión semanal".
- Público 18+ (Meta), 12 km alrededor del box.

## Formato del informe
1. Veredicto en una línea: ¿se puede publicar? (sí / sí con cambios / no).
2. Tabla de hallazgos: gravedad (BLOQUEA / IMPORTANTE / MEJORA) · dónde (archivo:línea o anuncio) · problema · arreglo concreto (texto nuevo exacto si es copy).
3. Puntuación de cada anuncio (1-10) y cuál lanzarías primero.
4. Lo que no has podido comprobar.
