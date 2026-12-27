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
