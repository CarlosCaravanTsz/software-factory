# PROTOTIPO · Editor del Workflow, simulación e historial de versiones

Este prototipo es desechable y responde al ticket «Workflow · ¿Cómo se ven el editor, la simulación y el historial de versiones?». Solo existe en la rama `prototype/workflow-editor-versiones`, creada a partir de la de la cartera.

## Cómo abrirlo

```bash
cd prototypes/diseno-reui-electron
npm run web      # o npm run esf en un equipo con escritorio
# abrir ?view=workflows&variant=A   (B, C)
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
| **B · Lienzo e inspector** | Tipo IDE: esquema a la izquierda, grafo de solo lectura en el centro e inspector a la derecha | Se elige una etapa en el grafo o en el esquema y se edita en el inspector | Panel inferior con pestañas: Problemas, Simulación (pinta el recorrido sobre el grafo), Cambios, Versiones, Projects y Registro |
| **C · Ciclo de la versión** | Versiones en una línea de tiempo a la izquierda y pasos Editar → Validar → Simular → Publicar → Adoptar → Migrar | Matriz de etapas por Ruta con casillas, una fila desplegable por etapa y las reglas escritas como frases | Un paso del ciclo cada una. En Validar se ven los grafos de las tres Rutas |

## Datos del escenario

- **v1 Activa:** una Revisión independiente y la Verificación sobre el SHA. La adoptan Ventanilla y Marea.
- **Borrador v2:** añade el Consejo de revisión (3 revisores, Codex) cuando el Alcance es Broad, Global o Specialized/deep. Los demás siguen pasando por la Revisión independiente.
- **WI-12, Ventanilla (Broad):** fijado en la v1, con una Asignación activa de Clef en Build. No se puede migrar mientras dure.
- **WI-13, Ventanilla (Medium):** fijado en la v1, sin Asignación activa y con dos Tasks autorizadas. Se puede migrar.
- **WI-15, Ventanilla (Global):** en triage, todavía sin versión.
- **WI-7, Marea:** fijado en la v1.
- **Aviso permanente:** la Búsqueda de secretos es obligatoria, pero solo corre en un hook y no es verificable sobre el SHA. Muestra cómo se ve un aviso que no bloquea.
