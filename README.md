# 🏠 DomoHaus

**Tu casa inteligente, a tu manera.**

DomoHaus es un panel de control gratuito y de código abierto para Home Assistant, creado para centralizar la gestión de la domótica en una interfaz personalizable y adaptada a distintos dispositivos.

El objetivo del proyecto es ofrecer una alternativa flexible para quienes desean controlar sus dispositivos, consultar sensores y tener sus automatizaciones favoritas a mano, sin límites artificiales en los selectores de entidades ni suscripciones propias de DomoHaus.

## ✨ ¿Qué puedes hacer con DomoHaus?

- Organizar dispositivos por habitaciones y categorías.
- Controlar luces, enchufes y otros dispositivos compatibles con Home Assistant.
- Consultar sensores, estados y valores de las entidades disponibles.
- Añadir accesos a automatizaciones, escenas, scripts y ayudantes.
- Personalizar el panel mediante el modo de edición y el catálogo ampliado de entidades.
- Utilizar vistas adaptadas a tablet, móvil y seguridad.
- Mantener DomoHaus y HausPanel como integraciones independientes.

DomoHaus utiliza las entidades e integraciones de tu instalación de Home Assistant. No sustituye a las integraciones de los fabricantes ni modifica sus requisitos de acceso.

## 📦 Instalación con HACS

**Requisito declarado:** Home Assistant 2024.7.0 o posterior y HACS instalado.

1. Abre HACS en Home Assistant.
2. En los tres puntos superiores, entra en **Repositorios personalizados**.
3. Añade `https://github.com/matieze29/DomoHaus` y selecciona la categoría **Integración**.
4. Busca **DomoHaus**, descárgalo y reinicia Home Assistant.
5. En **Ajustes → Dispositivos y servicios → Añadir integración**, busca **DomoHaus**.

Los paneles se abrirán como DomoHaus, DomoHaus Mobile y DomoHaus Security. El modo edición permite añadir automatizaciones, sensores, ayudantes y entidades visibles, así como mostrar todos los resultados en el catálogo. Las integraciones de los dispositivos deben estar configuradas previamente en Home Assistant.

Para la instalación manual, consulta [LEEME.txt](custom_components/domohaus/LEEME.txt).

## 🆕 Versión 1.45.0: diseños, avisos e inteligencia artificial

- **Ajustes → Apariencia → Diseños de panel:** seis estilos listos para aplicar (Nórdico luminoso, Cine nocturno, Hogar natural, Aurora cristal, Industrial compacto y Atardecer mediterráneo). Cambian la composición y el aspecto sin eliminar las tarjetas, páginas o dispositivos. Los colores son del panel; la distribución y el tema son de la pantalla.
- **Recogidas programadas:** en la lista de recogidas manuales, pulsa la campana y elige una hora y el mismo día o 1, 2, 3 o 7 días de antelación. El aviso es una automatización nativa de Home Assistant, con notificación persistente y, según tus integraciones, aviso adicional por Alexa, móvil o difusión de Google Assistant. Funciona con DomoHaus cerrado. Si cambias o eliminas una recogida, ajusta también el aviso en el editor de automatizaciones de HA: son independientes.
- **Ajustes → Conexión IA (administradores):** conecta OpenAI Conversation, Google Gemini, Ollama, Google Assistant SDK y Alexa Devices mediante Home Assistant. Selecciona un agente de conversación, motor TTS y destino de audio. No se almacenan claves API en DomoHaus. Los proveedores en la nube pueden tener costes y requisitos propios. ChatGPT Plus no incluye créditos API.
- **Altavoces y TV:** abre un reproductor y entra en Asistentes de voz e IA. Puedes enviar texto a un agente, solicitar que lea la respuesta en un reproductor compatible, acceder al centro Alexa o enviar comandos de Google Assistant SDK. La voz de Assist se configura en Home Assistant; la conversación del navegador es por texto. Google Assistant y Gemini son servicios distintos. DomoHaus no convierte los micrófonos de Echo o Google Home en micrófonos de ChatGPT.
- Nuevos textos en español e inglés. Disponibilidad según versión, entidades, permisos e integraciones de Home Assistant.

## 🆕 Versión 1.44.0: centro de Alexa

En los indicadores de Inicio, abre **Alexa** (administradores). DomoHaus no conecta directamente con Amazon ni guarda sus credenciales: instala y configura primero [Alexa Devices](https://www.home-assistant.io/integrations/alexa_devices/) o [Alexa Media Player](https://github.com/alandtse/alexa_media_player). La integración de terceros utiliza una API no oficial; las funciones disponibles pueden variar por cuenta, dispositivo, idioma y versión.

- Detecta dispositivos Echo, permite abrir sus controles multimedia, enviar comandos editables y ejecutar las rutinas expuestas como botones por Alexa Devices. Alexa Media Player también admite ejecutar rutinas por su nombre exacto.
- Incluye ejemplos editables de comandos para crear y cancelar alarmas, temporizadores y recordatorios. Muestra los sensores de próximos eventos si la integración los expone. Enviar una solicitud a Home Assistant no confirma que Alexa haya aceptado el comando.
- Envía mensajes hablados y anuncios a los destinos compatibles que expone la integración.
- **Drop In:** muestra el estado de privacidad disponible en Alexa Devices y abre el control nativo de Home Assistant. Alexa Media Player permite solicitar una notificación en el móvil para abrir Drop In. DomoHaus no inicia llamadas de audio/vídeo ni activa micrófonos o cámaras. La llamada se completa desde la aplicación Alexa.
- En **Automatizaciones y alarmas**, puedes programar comandos Alexa o rutinas expuestas como botones mediante disparadores horarios o por estado de una entidad. Home Assistant ejecuta las automatizaciones sin el navegador abierto.

## 🆕 Versión 1.43.0: recogidas y automatizaciones

### Recogidas domésticas

En **Ajustes de DomoHaus → Inicio → Indicadores de estado → Recogidas**, añade fechas para basura general, orgánicos, papel/cartón, envases, vidrio, sacas de césped y poda, muebles y recogidas personalizadas. Puedes configurarlas una vez, cada semana, cada dos semanas o cada cuatro semanas. El panel muestra los próximos 60 días, permite marcar cada recogida como preparada y sigue leyendo los calendarios de residuos de Home Assistant. Las fechas municipales deben introducirse manualmente o venir de un calendario compatible.

### Automatizaciones y alarmas

Abre **Automatizaciones y alarmas** en los indicadores de Inicio (administradores). El formulario rápido permite programar disparadores por hora y días de la semana o por cambio de estado de una entidad, con una acción que ejecuta una automatización, un script, una escena, enciende/apaga un dispositivo compatible o genera una notificación persistente de Home Assistant. Para alarmas sonoras, Alexa, alarmas de seguridad, condiciones y disparadores avanzados, abre el editor nativo de HA desde el mismo menú. La automatización se guarda en Home Assistant; no depende del navegador abierto y debe revisarse antes de usarla.

Nuevas opciones disponibles en español e inglés (otros idiomas utilizan inglés para los nuevos textos).

## 🔧 Cambios de la versión 1.42.0

- Identificadores, paneles, rutas y configuración independientes.
- Selector de entidades ampliado y filtros por categoría.
- Controles nativos de HA para automatizaciones, sin ejecución automática al tocar la tarjeta.
- Icono propio y archivos JavaScript modulares editables sin recompilación.
- Reglas de seguridad y permisos de administrador conservados.

## ☕ ¿Te gusta DomoHaus? ¡Invítanos a un café!

DomoHaus es gratuito. Si el proyecto te resulta útil y quieres agradecer el trabajo realizado, puedes apoyarnos con una pequeña aportación voluntaria cuando esté disponible el enlace de donaciones.

Tu apoyo ayuda a dedicar tiempo al mantenimiento, corregir errores, mejorar la compatibilidad con Home Assistant y desarrollar nuevas funcionalidades.

**No es obligatorio donar para descargar, utilizar o modificar DomoHaus.** Todas las aportaciones son voluntarias y no desbloquean funciones exclusivas.

También puedes contribuir de otras maneras:

- ⭐ Dale una estrella al repositorio.
- 💡 Comparte tus ideas y sugerencias en [Issues](https://github.com/matieze29/DomoHaus/issues).
- 🐛 Informa de errores de manera constructiva.
- 🤝 Colabora con código, traducciones o documentación.

¡Gracias por formar parte del proyecto!

## 🚧 Estado del proyecto

Versión experimental. Se han ejecutado pruebas estáticas y unitarias; pendiente de validar la instalación en Home Assistant real y la descarga de HACS. No desinstales HausPanel hasta verificar que DomoHaus funciona en tu equipo.

## 🌍 English summary

DomoHaus is a free, open-source custom integration for Home Assistant, designed to bring devices, sensors, automations, scenes, scripts and helpers together in customizable tablet, mobile and security dashboards. Install it through HACS as a custom integration repository. This is an experimental, independent fork. Voluntary support for ongoing maintenance is welcome; donations are never required to use the project.

## 📄 Licencia y créditos

DomoHaus es un fork no oficial de [HausPanel](https://github.com/alpacalabs-de/hauspanel) 1.42.0, licencia MIT, copyright 2026 Alpaca Labs.

Se conserva la [licencia MIT original](LICENSE) y su atribución. Revisión original: `cebea537355a1a65c764a7f0612e7fae94a1cb1c`. Este fork no está mantenido ni avalado por los autores del proyecto original.
