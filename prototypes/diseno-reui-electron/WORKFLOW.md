# PROTOTIPO · Editor del Workflow, simulación e historial de versiones

Este prototipo es desechable y responde al ticket «Workflow · ¿Cómo se ven el editor, la simulación y el historial de versiones?». Solo existe en la rama `prototype/workflow-editor-versiones`, creada a partir de la de la cartera.

## Cómo abrirlo

```bash
cd prototypes/diseno-reui-electron
npm run web      # o npm run esf en un equipo con escritorio
# abrir ?view=workflows&variant=B&dir=glass   (la elegida; A y C quedan como comparación)
```

- Para cambiar de variante, usa `[` / `]` o las flechas de la barra negra.
- «ver como» alterna entre Carlos (Superadmin, Gestor de Ventanilla y Marea) e Íñigo (Gestor solo de Marea).
- «Guion» muestra el escenario de aceptación y marca cada paso cuando se cumple.
- «Caso de fallo» quita la salida aprobada del Consejo en el Borrador.
- «Reiniciar» devuelve el estado inicial.
- El estado vive en memoria y lo comparten las tres variantes: lo que publicas en A aparece en B y en C.
- Las capturas están en [capturas/workflow/](capturas/workflow/).

## Variantes

| | Estructura | Cómo se edita | Dónde están la simulación y las versiones |
| --- | --- | --- | --- |
| **A · Pestañas** | Página de configuración. La versión se elige arriba y la validación siempre está visible | Etapas por Ruta y panel de la etapa en pestañas: Transiciones, Grafo, Cambios… | Cada una en su pestaña. Projects reúne la adopción, los Work Items y los Ajustes |
| **B · Lienzo e inspector** (elegida) | Tipo IDE: esquema a la izquierda, grafo editable en el centro e inspector a la derecha | Sobre un Borrador, el grafo se edita: trazar una transición arrastrando de una etapa a otra, quitarla con Supr, añadir una etapa del catálogo a la Ruta o quitarla, mover los nodos. Al elegir una etapa o una transición, el inspector la edita | Panel inferior con pestañas: Problemas, Simulación (pinta el recorrido sobre el grafo), Cambios, Versiones, Projects y Registro |
| **C · Ciclo de la versión** | Versiones en una línea de tiempo a la izquierda y pasos Editar → Validar → Simular → Publicar → Adoptar → Migrar | Matriz de etapas por Ruta con casillas, una fila desplegable por etapa y las reglas escritas como frases | Un paso del ciclo cada una. En Validar se ven los grafos de las tres Rutas |

## Decisión del operador

- **Variante base: B · Lienzo e inspector, con el estilo B · Glass sutil.**
- **El grafo del centro es editable.** Esto sustituye el «grafo de solo lectura» que fijó la decisión del modelo del Workflow. Lo que se mantiene:
  - Solo se edita un Borrador y solo lo edita el Superadmin. Una versión Activa o Retirada se ve en el grafo pero no se cambia.
  - Cada cambio hecho en el grafo pasa por la misma validación, el mismo diff y el mismo registro que los hechos en el inspector.
  - Las posiciones movidas a mano son de la vista y no entran en la versión.
- **Cómo se edita en el grafo:**
  - Arrastrar del punto inferior de una etapa a otra traza una transición. Si va hacia atrás en la Ruta, es una devolución con un máximo de 2. Si va a Cancelación, vale siempre. En cualquier otro caso, la dispara el resultado aprobado. Al trazarla, el inspector la abre para fijar su condición.
  - Al elegir una arista, el inspector muestra su resultado, la condición de Alcance, el máximo de devoluciones y el botón para quitarla.
  - «Añadir etapa» trae una etapa del catálogo cerrado a la Ruta, en su sitio del catálogo. Supr la quita de la Ruta. Triage, Cierre y Cancelación no se pueden quitar.
- **Nueva comprobación de la validación:** una etapa que está en una Ruta pero a la que no llega ninguna transición de esa Ruta es un error. Con el grafo editable es el fallo típico: añadir una etapa y no trazarle entrada.
- **Adopción, Ajustes del Project y «Migrar a vN»:** se quedan en la pestaña Projects del panel inferior de Workflows, junto con los Asuntos «Nueva versión disponible» y los Work Items fijados en cada versión.
- **Simulación:** por ahora basta con elegir la Ruta, el Alcance y el resultado de cada etapa (aprobado o devuelto). Los demás predicados (rutas de archivos, Urgencia, etiquetas) quedan para más adelante.
- **Capa obligatoria que solo corre en un hook:** se queda como un aviso permanente en Problemas que no bloquea publicar ni pide confirmación.

## Datos del escenario

- **v1 Activa:** una Revisión independiente y la Verificación sobre el SHA. La adoptan Ventanilla y Marea.
- **Borrador v2:** añade el Consejo de revisión (3 revisores, Codex) cuando el Alcance es Broad, Global o Specialized/deep. Los demás siguen pasando por la Revisión independiente.
- **WI-12, Ventanilla (Broad):** fijado en la v1, con una Asignación activa de Clef en Build. No se puede migrar mientras dure.
- **WI-13, Ventanilla (Medium):** fijado en la v1, sin Asignación activa y con dos Tasks autorizadas. Se puede migrar.
- **WI-15, Ventanilla (Global):** en triage, todavía sin versión.
- **WI-7, Marea:** fijado en la v1.
- **Aviso permanente:** la Búsqueda de secretos es obligatoria, pero solo corre en un hook y no es verificable sobre el SHA. Muestra cómo se ve un aviso que no bloquea.
