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

## Decisión del operador (15 dic 2026)

Se elige **A · Cartera → Project**, con la vista de Projects por salud de C como tercera forma de ver la global, junto a «Cartera» y «Calendario». Se aceptan las reglas de arriba con estos ajustes:

- **Carga:** Tasks con un Run en curso. No son horas de personas.
- **Salud:** «Bloqueado» si hay una Task bloqueada en un Work Item cuya fecha objetivo vence en 7 días o menos. «En riesgo» si el avance de un Work Item es menor que la parte transcurrida hasta su fecha objetivo. «Al día» en el resto. Sin umbrales configurables.
- **Arrastre:** al cerrar el periodo, las Tasks sin verificar van a la Cola y un Gestor decide si pasan al siguiente periodo o vuelven al backlog. Nunca se arrastran solas. Cada Run y su costo cuentan en el periodo en que empezó.
- **Gantt:** solo lectura. Las dependencias son «fin → inicio» entre Tasks del mismo Project. Los Work Items sin Tasks van en «Sin fechas».
- **Cola:** respeta el Project elegido, avisa «N asuntos más en otros Projects» y no depende del alcance. Para un Lector es «Esperan a un Gestor» y es de solo lectura.
- **Repositorio compartido** (después del piloto): todo se cuenta por Project y nunca por repositorio. Quien solo ve B no ve ramas ni PR de A. Un conflicto causado por A se muestra en B como «conflicto en el repositorio» sin nombrar el origen.
- **Calendario:** inicios y cierres de periodo, fechas objetivo y reuniones registradas a mano. No calcula nada y no se sincroniza con calendarios externos en el MVP.
