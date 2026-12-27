# DomoHaus

Integración de Home Assistant con tres paneles adaptados a tablet, móvil y seguridad. Fork no oficial del proyecto [HausPanel](https://github.com/alpacalabs-de/hauspanel) 1.42.0, licencia MIT, copyright 2026 Alpaca Labs.

## Instalación con HACS

1. Abre HACS en Home Assistant.
2. En los tres puntos superiores, entra en **Repositorios personalizados**.
3. Añade la URL de este repositorio, seleccionando **Integración**.
4. Descarga DomoHaus y reinicia Home Assistant.
5. En **Ajustes → Dispositivos y servicios → Añadir integración**, busca DomoHaus.

Los paneles se abrirán como DomoHaus, DomoHaus Mobile y DomoHaus Security. El modo edición permite añadir automatizaciones, sensores, ayudantes y entidades visibles, así como mostrar todos los resultados en el catálogo. Las integraciones de los dispositivos deben estar configuradas en Home Assistant.

## Cambios de esta versión

- Identificadores, paneles, rutas y configuración independientes.
- Selector de entidades ampliado y filtros por categoría.
- Controles nativos de HA para automatizaciones, sin ejecución automática al tocar la tarjeta.
- Icono propio y archivos JavaScript modulares editables sin recompilación.
- Reglas de seguridad y permisos de administrador conservados.

## Estado

Versión experimental. Se han ejecutado pruebas estáticas y unitarias; pendiente de validar la instalación en Home Assistant real y la descarga de HACS. No desinstales HausPanel hasta verificar que DomoHaus funciona en tu equipo.

Consulta LEEME.txt para la instalación manual y el resultado de las pruebas.

## Licencia y origen

MIT. Incluye la licencia original y atribución correspondiente. Revisión original: cebea537355a1a65c764a7f0612e7fae94a1cb1c. Este fork no está mantenido ni avalado por los autores del proyecto original.
