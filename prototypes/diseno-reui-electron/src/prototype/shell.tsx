// PROTOTIPO · shell de ESF adaptado de @reui/app-shell-18 (barra lateral flotante,
// panel principal inset y panel derecho en flujo que pasa a Sheet en ventanas estrechas).
// Añade lo propio de Electron: zona arrastrable, hueco de los semáforos de macOS y de
// los controles nativos de Windows (Window Controls Overlay).
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { cn } from "cn"
import {
  BellIcon,
  BookOpenIcon,
  BotIcon,
  CalendarIcon,
  ChartGanttIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  CircleCheckIcon,
  CircleDotIcon,
  FileCheckIcon,
  FolderKanbanIcon,
  HashIcon,
  InboxIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  MessagesSquareIcon,
  PackageIcon,
  PlayIcon,
  SettingsIcon,
  SparklesIcon,
  WifiIcon,
  WifiOffIcon,
  WorkflowIcon,
  EyeIcon,
  CheckIcon,
} from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@/components/ui/sidebar"

import { ORG_CHANNELS, PROJECTS, TASKS, VIEW_CHANNELS, type ProjectId } from "./data"
import { PERSONAS } from "./cartera/data"
import { platform, type ProjectFilter, type ProtoState, type ViewId } from "./proto-state"

// ── Panel lateral derecho (hilo o detalle) ──
// En ventanas ≥ 1100px vive en el flujo y empuja el centro; por debajo es una Sheet.
const PANEL_BREAKPOINT = 1100

type PanelCtx = { open: boolean; setOpen: (open: boolean) => void; narrow: boolean }
const PanelContext = createContext<PanelCtx>({ open: true, setOpen: () => {}, narrow: false })
export const useSidePanel = () => useContext(PanelContext)

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.innerWidth < PANEL_BREAKPOINT)
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < PANEL_BREAKPOINT)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])
  return narrow
}

// ── Navegación ──
type NavItem = { id: ViewId; label: string; icon: ReactNode; count?: number; attention?: boolean }

const pendientes = TASKS.filter((t) => t.actua === "tu").length

const NAV_TRABAJO: NavItem[] = [
  { id: "board", label: "Agent Board", icon: <MessagesSquareIcon /> },
  { id: "bandeja", label: "Bandeja", icon: <InboxIcon />, count: 5 },
  { id: "cola", label: "Cola de atención", icon: <BellIcon />, count: pendientes, attention: true },
  { id: "kanban", label: "Kanban", icon: <FolderKanbanIcon /> },
  { id: "agentes", label: "Agentes", icon: <BotIcon /> },
  { id: "ejecuciones", label: "Ejecuciones", icon: <PlayIcon /> },
  { id: "evidencia", label: "Evidencia de PR", icon: <FileCheckIcon /> },
]
const NAV_PLAN: NavItem[] = [
  { id: "refinamiento", label: "Refinamiento", icon: <SparklesIcon /> },
  { id: "cartera", label: "Cartera", icon: <LayoutDashboardIcon /> },
  { id: "calendario", label: "Calendario", icon: <CalendarIcon /> },
  { id: "gantt", label: "Gantt", icon: <ChartGanttIcon /> },
]
const NAV_FABRICA: NavItem[] = [
  { id: "conocimiento", label: "Conocimiento", icon: <BookOpenIcon /> },
  { id: "recursos", label: "Recursos", icon: <PackageIcon /> },
  { id: "workflows", label: "Workflows", icon: <WorkflowIcon /> },
  { id: "configuracion", label: "Configuración", icon: <SettingsIcon /> },
]

function NavGroup({ label, items, view, onView }: { label: string; items: NavItem[]; view: ViewId; onView: (v: ViewId) => void }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                size="sm"
                isActive={view === item.id}
                tooltip={item.label}
                onClick={() => onView(item.id)}
                aria-current={view === item.id ? "page" : undefined}
              >
                {item.icon}
                <span>{item.label}</span>
              </SidebarMenuButton>
              {item.count ? (
                <SidebarMenuBadge>
                  {item.attention ? (
                    <Badge variant="warning-light" size="sm" className="tabular-nums">
                      {item.count}
                    </Badge>
                  ) : (
                    <span className="tabular-nums">{item.count}</span>
                  )}
                </SidebarMenuBadge>
              ) : null}
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

// Árbol de un Project Channel: Work Items → Tasks; «!» marca lo que decides tú.
function ProjectChannel({ id, active, onOpen }: { id: ProjectId; active: boolean; onOpen: () => void }) {
  const project = PROJECTS[id]
  const items = Array.from(new Set(TASKS.filter((t) => t.project === id).map((t) => t.workItem)))
  return (
    <Collapsible defaultOpen={id === "VE"} render={<SidebarMenuItem />}>
      <SidebarMenuButton size="sm" isActive={active} onClick={onOpen} tooltip={`#${project.channel}`}>
        <HashIcon />
        <span>{project.channel}</span>
      </SidebarMenuButton>
      <CollapsibleTrigger
        render={<SidebarMenuAction aria-label={`Desplegar el trabajo de ${project.name}`} className="data-panel-open:rotate-90" />}
      >
        <ChevronRightIcon aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {items.map((wi) => {
            const tasks = TASKS.filter((t) => t.workItem === wi)
            const mine = tasks.some((t) => t.actua === "tu")
            const done = tasks.every((t) => t.column === "hecha")
            return (
              <SidebarMenuSubItem key={wi}>
                <SidebarMenuSubButton size="sm" onClick={onOpen}>
                  {done ? <CircleCheckIcon /> : <CircleDotIcon />}
                  <span>{wi}</span>
                  {mine ? (
                    <span className="text-warning-foreground dark:text-warning ml-auto font-semibold" aria-label="Decides tú">
                      !
                    </span>
                  ) : null}
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            )
          })}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

function ProjectSwitcher({ project, onProject, acceso }: { project: ProjectFilter; onProject: (p: ProjectFilter) => void; acceso: ProjectId[] }) {
  const label = project === "todos" ? "Todos mis Projects" : PROJECTS[project].name
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            size="lg"
            className="data-popup-open:bg-sidebar-accent"
            aria-label="Cambiar de Project"
          />
        }
      >
        <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold">
          ESF
        </span>
        <span className="grid min-w-0 flex-1 text-left leading-tight">
          <span className="truncate text-sm font-medium">{label}</span>
          <span className="text-muted-foreground truncate text-xs">Organization · org-ficticia</span>
        </span>
        <ChevronsUpDownIcon className="text-muted-foreground ml-auto size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Filtro de Project</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => onProject("todos")}>
            <EyeIcon />
            Todos mis Projects
            {project === "todos" ? <CheckIcon className="ml-auto" /> : null}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {(Object.keys(PROJECTS) as ProjectId[]).filter((id) => acceso.includes(id)).map((id) => (
            <DropdownMenuItem key={id} onClick={() => onProject(id)}>
              <span className={cn("size-2 rounded-full", PROJECTS[id].dot)} aria-hidden="true" />
              {PROJECTS[id].name}
              <span className="text-muted-foreground ml-auto font-mono text-xs">{PROJECTS[id].repo.split("/")[1]}</span>
              {project === id ? <CheckIcon /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function EnvironmentStatus({ offline }: { offline: boolean }) {
  return (
    <div className="flex items-center gap-2 px-2 py-1 text-xs group-data-[collapsible=icon]:hidden" role="status">
      {offline ? (
        <WifiOffIcon className="text-destructive-foreground dark:text-destructive size-3.5" aria-hidden="true" />
      ) : (
        <WifiIcon className="text-success-foreground dark:text-success size-3.5" aria-hidden="true" />
      )}
      <span className="text-muted-foreground truncate">
        {offline ? "Sin conexión con ESF · reintentando" : "escritorio-carlos · Puente conectado"}
      </span>
    </div>
  )
}

function UserRow({ persona }: { persona: ProtoState["persona"] }) {
  const who = PERSONAS[persona]
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg">
          <Avatar className="size-8">
            <AvatarFallback>{who.name.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate text-sm font-medium">{who.name}</span>
            <span className="text-muted-foreground truncate text-xs">{who.rol}</span>
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function AppSidebar({ s, set }: { s: ProtoState; set: (p: Partial<ProtoState>) => void }) {
  const onView = (view: ViewId) => set({ view })
  const acceso = PERSONAS[s.persona].acceso
  const projects = (Object.keys(PROJECTS) as ProjectId[]).filter((id) => acceso.includes(id) && (s.project === "todos" || s.project === id))
  return (
    <Sidebar variant="floating" collapsible="icon">
      {/* Cabecera arrastrable; en macOS deja libre el hueco de los semáforos */}
      <SidebarHeader className={cn("esf-drag gap-1", platform === "darwin" && "pt-9")}>
        <SidebarMenu>
          <SidebarMenuItem>
            <ProjectSwitcher project={s.project} onProject={(project) => set({ project })} acceso={acceso} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavGroup label="Trabajo" items={NAV_TRABAJO} view={s.view} onView={onView} />
        <SidebarGroup>
          <SidebarGroupLabel>Channels</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {projects.map((id) => (
                <ProjectChannel key={id} id={id} active={s.view === "board" && id === "VE"} onOpen={() => onView("board")} />
              ))}
              {ORG_CHANNELS.map((c) => (
                <SidebarMenuItem key={c.id}>
                  <SidebarMenuButton size="sm" tooltip={c.desc} onClick={() => onView("board")}>
                    <HashIcon />
                    <span>{c.name}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {VIEW_CHANNELS.map((c) => (
                <SidebarMenuItem key={c.id}>
                  <SidebarMenuButton size="sm" tooltip={c.desc} onClick={() => onView(c.id === "human-approvals" ? "cola" : "ejecuciones")}>
                    <ListChecksIcon />
                    <span>{c.name}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <NavGroup label="Planificación" items={NAV_PLAN} view={s.view} onView={onView} />
        <NavGroup label="Fábrica" items={NAV_FABRICA} view={s.view} onView={onView} />
      </SidebarContent>
      <SidebarFooter className="gap-1">
        <EnvironmentStatus offline={s.state === "desconectado"} />
        <UserRow persona={s.persona} />
      </SidebarFooter>
    </Sidebar>
  )
}

// ── Cabecera de un panel: arrastrable, y la del extremo derecho reserva el hueco
// de los controles nativos de Windows/Linux (env(titlebar-area-*) de Window Controls Overlay).
export function PanelHeader({ children, className, trailing = false }: { children: ReactNode; className?: string; trailing?: boolean }) {
  return (
    <div
      className={cn("esf-drag flex h-(--header-height) shrink-0 items-center gap-2 border-b px-4", className)}
      style={
        // Windows/Linux: los controles nativos (titleBarOverlay) ocupan ~138px arriba a la derecha.
        // env(titlebar-area-*) da el valor exacto donde Window Controls Overlay lo expone.
        trailing && (platform === "win32" || platform === "linux")
          ? ({ paddingRight: "max(146px, calc(100vw - env(titlebar-area-x, 0px) - env(titlebar-area-width, 100vw) + 0.5rem))" } as CSSProperties)
          : undefined
      }
    >
      {children}
    </div>
  )
}

export function Shell({
  s,
  set,
  children,
  panel,
  panelTitle,
}: {
  s: ProtoState
  set: (p: Partial<ProtoState>) => void
  children: ReactNode
  panel?: ReactNode
  panelTitle?: string
}) {
  const narrow = useNarrow()
  // En ventana estrecha el panel empieza cerrado (Sheet) para no tapar el canal.
  const [open, setOpen] = useState(() => window.innerWidth >= PANEL_BREAKPOINT)
  const hasPanel = Boolean(panel)

  return (
    <PanelContext.Provider value={{ open, setOpen, narrow }}>
      <SidebarProvider
        className="esf-window esf-drag h-svh"
        style={
          {
            "--sidebar-width": "256px",
            "--sidebar": "var(--background)",
            "--header-height": "52px",
          } as CSSProperties
        }
      >
        <AppSidebar s={s} set={set} />
        <SidebarInset
          data-no-drag
          className="bg-background m-2 flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border shadow-xs md:ml-0"
        >
          {children}
        </SidebarInset>
        {hasPanel && !narrow ? (
          <aside
            data-no-drag
            aria-label={panelTitle}
            inert={!open}
            className={cn(
              "h-svh shrink-0 overflow-hidden transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              open ? "w-[min(32vw,460px)] min-w-[380px]" : "w-0 min-w-0"
            )}
          >
            <div className="bg-background my-2 me-2 flex h-[calc(100%-1rem)] flex-col overflow-hidden rounded-2xl border shadow-xs">
              {panel}
            </div>
          </aside>
        ) : null}
        {hasPanel && narrow ? (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md" showCloseButton={false}>
              <SheetTitle className="sr-only">{panelTitle}</SheetTitle>
              <SheetDescription className="sr-only">Panel lateral</SheetDescription>
              {panel}
            </SheetContent>
          </Sheet>
        ) : null}
      </SidebarProvider>
    </PanelContext.Provider>
  )
}
