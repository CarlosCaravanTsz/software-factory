# ESF absorbe la administración de recursos de Fleet y distribuye solo por PR a main, fuera de los Work Items

ESF replica la capacidad de Fleet en lugar de integrarlo. Toma el formato del catálogo con procedencia y digest, el lock en cada repositorio y el registro de cada destino por separado. El Catálogo forma parte del estado de ESF en la nube. Cada Distribución llega a la rama main de un Repository con un PR que necesita CI y merge humano, y nunca con un commit directo. La Distribución es una operación propia: no es un Work Item ni se convierte en uno. Se decidió así por tres motivos. Fleet solo se puede manejar desde su propia ventana. Fleet hace commits directos en todas las ramas, lo que choca con el merge humano. Y en GitHub Fleet sobrescribe sin aviso las personalizaciones locales. En cambio, convertir una copia de archivos en un Work Item obligaría a crear issues, Runs y revisiones donde ningún agente trabaja.

## Considered Options

- **Integrar Fleet como motor de distribución.** Fleet no tiene CLI, API ni MCP para instalar, y habría que cambiar en él la inyección, la detección de personalizaciones, la retirada y la reversión en GitHub. Se habrían mantenido dos productos con el mismo estado.
- **Distribuir mediante un Work Item de tipo Change, con una Task por Repository.** Habría heredado la Autorización, el issue, la Revisión independiente y el PR verificado, a costa de crear trabajo de ingeniería ficticio para copiar archivos.
- **Catálogo en un repositorio de GitHub, como `fleet-assets`.** Habría dado portabilidad e historial en Git, pero obligaba a sincronizar dos fuentes de verdad sobre permisos y retiradas.

## Consequences

- Un conflicto entre una Distribución y una Personalización solo se resuelve en ESF: se conserva la Personalización o se sobrescribe, archivo por archivo o clave por clave. Para combinar los dos cambios hay que hacer después un Work Item normal.
- Un PR de Distribución con la CI en rojo no se integra nunca. Se reintenta o se descarta, y lo demás queda en otros Work Items.
- Revertir es adoptar otra versión y genera nuevos PRs de Distribución. Retirar una versión del Catálogo avisa a los Projects que la tienen, pero no cambia ningún Repository.
- `fleet-assets` y los `fleet.lock.json` existentes se migran con un primer PR de Distribución. A partir de entonces, Fleet no escribe en los repositorios de los Projects.
