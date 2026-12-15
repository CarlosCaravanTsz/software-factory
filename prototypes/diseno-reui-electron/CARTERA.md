# PROTOTIPO · Cartera de clientes y proyectos

Este prototipo es desechable. Responde al ticket «¿Cómo se planifica y supervisa la cartera de clientes y proyectos?». Vive solo en la rama `prototype/cartera-planificacion`, que parte de la del diseño ReUI en Electron.

## Cómo abrirlo

```bash
cd prototypes/diseno-reui-electron
npm run web      # o npm run esf en un equipo con escritorio
# abrir ?view=cartera&variant=A   (B, C)
```

- `[` / `]` o las flechas de la barra superior cambian la variante.
- «ver como» cambia entre Carlos (Superadmin) y Lucía (Lectora, solo Ventanilla).
- El selector de Project de la barra lateral es el filtro común: «Todos mis Projects» muestra la vista global y un Project abre su vista.
- Cada indicador abre «¿Cómo se calcula?» con las Tasks y los Runs que cuenta y los que excluye.
- Las capturas están en [capturas/cartera/](capturas/cartera/).

## Variantes

| | Estructura | Project | Plan |
| --- | --- | --- | --- |
| **A · Cartera → Project** | Página global con Clientes y sus Projects, cifras y la Cola. Un Project abre su página | Pestañas Backlog · Sprint/Mes · Gantt · Estadísticas | Kanban del periodo elegido |
| **B · Línea de tiempo primero** | Una sola superficie: el Gantt de toda la cartera, con las cifras arriba y el detalle a la derecha | El filtro solo recorta filas | Gantt; el backlog sin fechas va debajo |
| **C · Mesa del periodo** | Kanban de Projects por salud, con «Tú decides» a la izquierda | Backlog a la izquierda y tablero del periodo a la derecha | «Planificar en…» propone el periodo sin autorizar |

## Propuesta de cálculo (común a las tres)

- **Unidad que se planifica:** la Task, en un Periodo del Project (sprint o mes, según el Project). El Work Item lleva la fecha objetivo.
- **Avance:** Tasks obligatorias verificadas ÷ Tasks obligatorias. El global suma Tasks y no promedia porcentajes. Las opcionales no cuentan.
- **Reintentos:** una Task cuenta una sola vez. Cada Run suma en «Runs» y en el costo.
- **Bloqueadas:** las que tienen una dependencia sin verificar. Lo que espera a una persona es la Cola, no un bloqueo.
- **Carga:** Runs en curso, más las Tasks autorizadas que esperan.
- **Costo:** la suma de lo que informa cada Run. Los Runs «sin dato» se indican aparte, nunca como cero.
- **Arrastre:** VE-42 empezó en S1 y no terminó. Cuenta como no terminada en S1, se mueve a S2 con «viene de S1» y solo se completa en S2.
- **Gantt:** la barra es la ejecución real (del primer Run a la verificación). La sombra es el periodo planificado. La fila del Work Item llega hasta su fecha objetivo y las flechas son dependencias entre Tasks.
