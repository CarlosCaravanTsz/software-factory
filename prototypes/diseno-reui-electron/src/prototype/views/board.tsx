// PROTOTIPO · Agent Board: Project Channel + Thread lateral (variante elegida en el ticket
// «Agent Board · ¿Cómo se trabaja en la vista de canales e hilos del MVP?»).
// Composición: Message/Bubble/MessageGroup (c-message-6), Frame, Timeline (c-timeline-4),
// Alert, Empty (c-empty-1), Skeleton, InputGroup. Sin controles hechos a mano.
import { useState } from "react"
import { toast } from "sonner"
import {
  BotIcon,
  CircleCheckIcon,
  GitPullRequestArrowIcon,
  HashIcon,
  RefreshCwIcon,
  SendIcon,
  ShieldCheckIcon,
  WifiOffIcon,
  XIcon,
  PanelRightOpenIcon,
  GitCommitHorizontalIcon,
} from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline"
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/components/ui/input-group"
import { Message, MessageAvatar, MessageContent, MessageGroup, MessageHeader } from "@/components/ui/message"
import { Skeleton } from "@/components/ui/skeleton"
import { SidebarTrigger } from "@/components/ui/sidebar"

import { ActuaBadge } from "../actua"
import { ACTORS, CHANNEL_MESSAGES, THREAD_MESSAGES, type Message as Msg } from "../data"
import type { DemoState } from "../proto-state"
import { PanelHeader, useSidePanel } from "../shell"

const LONG =
  "Revisé el flujo completo con recepción: cuando el paciente responde con un número fijo, el proveedor lo acepta pero WhatsApp lo rechaza horas después y la cita queda creada sin confirmación. Propongo validar contra E.164 y además consultar el tipo de línea antes de crear la cita, con un mensaje de error que diga exactamente qué número falló y cómo corregirlo, sin perder lo que la persona ya escribió en el formulario."

function ActorAvatar({ id }: { id: string }) {
  const actor = ACTORS[id]
  return (
    <Avatar>
      <AvatarFallback className={actor.kind === "agent" ? "bg-muted" : undefined}>
        {actor.kind === "agent" ? <BotIcon className="size-4" aria-hidden="true" /> : actor.initials}
      </AvatarFallback>
    </Avatar>
  )
}

function ChannelMessage({ m, onThread, long }: { m: Msg; onThread: () => void; long: boolean }) {
  const actor = ACTORS[m.author]
  const variant = m.kind === "decision" ? "tinted" : m.kind === "evidencia" ? "outline" : "ghost"
  return (
    <Message>
      <MessageAvatar className="self-start">
        <ActorAvatar id={m.author} />
      </MessageAvatar>
      <MessageContent>
        <MessageHeader className="gap-2">
          <span className="text-foreground">{actor.name}</span>
          {actor.kind === "agent" ? (
            <Badge variant="outline" size="xs">
              {actor.especialidad}
            </Badge>
          ) : null}
          <span className="tabular-nums">{m.time}</span>
        </MessageHeader>
        <Bubble variant={variant}>
          <BubbleContent>{long && m.id === "m6" ? LONG : m.text}</BubbleContent>
        </Bubble>
        {m.replies ? (
          <Button variant="link" size="xs" className="w-fit px-0" onClick={onThread}>
            {m.replies} respuestas en el Thread
          </Button>
        ) : null}
      </MessageContent>
    </Message>
  )
}

function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Cargando mensajes">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-2">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-4 w-2/3 max-w-md" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function BoardMain({ state }: { state: DemoState }) {
  const { open, setOpen } = useSidePanel()
  const offline = state === "desconectado"
  const long = state === "largo"

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PanelHeader trailing={!open}>
        <SidebarTrigger className="-ms-1.5" />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <HashIcon className="text-muted-foreground size-4" aria-hidden="true" />
          <h1 className="truncate text-sm font-semibold tracking-tight">ventanilla</h1>
          <Badge variant="outline" size="sm" className="hidden sm:inline-flex">
            Project · Ventanilla
          </Badge>
        </div>
        <AvatarGroup className="hidden md:flex">
          {["carlos", "lucia", "atlas", "clef"].map((id) => (
            <ActorAvatar key={id} id={id} />
          ))}
        </AvatarGroup>
        {!open ? (
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            <PanelRightOpenIcon data-icon="inline-start" aria-hidden="true" />
            Thread
          </Button>
        ) : null}
      </PanelHeader>

      {offline ? (
        <Alert variant="warning" className="m-4 mb-0 w-auto">
          <WifiOffIcon aria-hidden="true" />
          <AlertTitle>Sin conexión con ESF</AlertTitle>
          <AlertDescription>
            Los mensajes quedan en cola y se envían al reconectar. No hay decisiones sin conexión.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-6">
        {state === "cargando" ? (
          <FeedSkeleton />
        ) : state === "error" ? (
          <Alert variant="destructive">
            <AlertTitle>No se pudieron cargar los mensajes de #ventanilla</AlertTitle>
            <AlertDescription>El Diario del Project no respondió. Tus borradores siguen guardados.</AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm">
                <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
                Reintentar
              </Button>
            </AlertAction>
          </Alert>
        ) : state === "vacio" ? (
          <Empty className="my-auto">
            <EmptyHeader>
              <EmptyTitle>#ventanilla aún no tiene mensajes</EmptyTitle>
              <EmptyDescription>
                Aquí se coordinan las personas y los agentes de Ventanilla. Cada mensaje abre su propio Thread.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button>Escribir el primer mensaje</Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="mt-auto flex flex-col gap-5">
            <MessageGroup className="gap-5">
              {CHANNEL_MESSAGES.map((m) => (
                <ChannelMessage key={m.id} m={m} long={long} onThread={() => setOpen(true)} />
              ))}
            </MessageGroup>
          </div>
        )}
      </div>

      <form
        className="shrink-0 p-3 pt-0 sm:px-6"
        onSubmit={(e) => {
          e.preventDefault()
          toast(offline ? "Mensaje en cola: se enviará al reconectar" : "Mensaje enviado a #ventanilla")
        }}
      >
        <InputGroup>
          <InputGroupTextarea rows={2} placeholder="Escribe en #ventanilla · @ para mencionar" aria-label="Mensaje para #ventanilla" />
          <InputGroupAddon align="block-end">
            <span className="text-muted-foreground text-xs">
              {offline ? "Sin conexión · se enviará al reconectar" : "Enter envía · Shift+Enter salta línea"}
            </span>
            <InputGroupButton type="submit" variant="default" size="icon-xs" className="ml-auto" aria-label="Enviar mensaje">
              <SendIcon aria-hidden="true" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  )
}

const CHECKS = [
  { id: 1, title: "CI en verde", detail: "4 jobs · 3 min 12 s", date: "10:02", icon: <ShieldCheckIcon className="size-3.5" aria-hidden="true" /> },
  { id: 2, title: "Revisión independiente", detail: "Lumen · Codex gpt-5.5 · sin hallazgos bloqueantes", date: "10:21", icon: <CircleCheckIcon className="size-3.5" aria-hidden="true" /> },
  { id: 3, title: "Verificación 3/3", detail: "Validación E.164 · mensaje de error · regresión del alta", date: "10:34", icon: <CircleCheckIcon className="size-3.5" aria-hidden="true" /> },
]

export function ThreadPanel({ state }: { state: DemoState }) {
  const { setOpen } = useSidePanel()
  const offline = state === "desconectado"
  const [decided, setDecided] = useState(false)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader trailing>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-muted-foreground text-xs">Thread de trabajo · Task</span>
          <h2 className="truncate text-sm font-semibold tracking-tight">Validar el número antes de crear la cita</h2>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Cerrar el Thread">
          <XIcon aria-hidden="true" />
        </Button>
      </PanelHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {/* Quién debe actuar: la primera línea que se lee */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <ActuaBadge actua={decided ? "nadie" : "tu"} label={decided ? "Decidido · merge en curso" : undefined} />
            <Badge variant="outline" size="sm">
              <span className="size-1.5 rounded-full bg-sky-500 dark:bg-sky-400" aria-hidden="true" />
              Ventanilla
            </Badge>
            <span className="text-muted-foreground font-mono text-xs">VE-41 · #41</span>
          </div>
          <p className="text-sm">
            {decided ? "ESF hace el merge de 4c2e9aa y cerrará el issue." : "Carlos debe aprobar el PR #88. La Task está en Aceptación y nada la bloquea."}
          </p>
        </div>

        <Frame dense stacked spacing="sm">
          <Collapsible defaultOpen={false} render={<FramePanel />}>
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium outline-none focus-visible:underline">
              Tarjeta de la Task
              <span className="text-muted-foreground text-xs font-normal">Aceptación · Ruta Focused</span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">Work Item</dt>
                <dd>Alta de citas por WhatsApp</dd>
                <dt className="text-muted-foreground">Autorizó</dt>
                <dd>Carlos · ayer 18:20</dd>
                <dt className="text-muted-foreground">Build</dt>
                <dd>Clef · Claude claude-opus-5-5 · alto</dd>
                <dt className="text-muted-foreground">Repositorio</dt>
                <dd className="font-mono text-xs leading-5">org-ficticia/ventanilla</dd>
              </dl>
            </CollapsibleContent>
          </Collapsible>
          <Collapsible defaultOpen render={<FramePanel />}>
            <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium outline-none focus-visible:underline">
              Evidencia vigente
              <span className="text-muted-foreground flex items-center gap-1 font-mono text-xs font-normal">
                <GitCommitHorizontalIcon className="size-3.5" aria-hidden="true" />
                4c2e9aa
              </span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Timeline defaultValue={3} className="mt-3">
                {CHECKS.map((item) => (
                  <TimelineItem key={item.id} step={item.id} className="group-data-[orientation=vertical]/timeline:ms-10">
                    <TimelineHeader>
                      <TimelineSeparator className="group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.5rem-0.25rem)] group-data-[orientation=vertical]/timeline:translate-y-6.5" />
                      <TimelineTitle className="mt-0.5">{item.title}</TimelineTitle>
                      <TimelineIndicator className="bg-primary/10 group-data-completed/timeline-item:bg-primary group-data-completed/timeline-item:text-primary-foreground flex size-6 items-center justify-center border-none group-data-[orientation=vertical]/timeline:-left-7">
                        {item.icon}
                      </TimelineIndicator>
                    </TimelineHeader>
                    <TimelineContent>
                      {item.detail}
                      <TimelineDate className="mt-1 mb-0 tabular-nums">{item.date}</TimelineDate>
                    </TimelineContent>
                  </TimelineItem>
                ))}
              </Timeline>
            </CollapsibleContent>
          </Collapsible>
        </Frame>

        <MessageGroup className="gap-4">
          {THREAD_MESSAGES.map((m) => (
            <ChannelMessage key={m.id} m={m} long={false} onThread={() => undefined} />
          ))}
        </MessageGroup>
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t p-3">
        <Frame dense spacing="sm">
          <FrameHeader>
            <FrameTitle>Tu decisión</FrameTitle>
            <FrameDescription>
              {offline ? "Sin conexión: no se puede decidir hasta reconectar." : "Aprobar PR incluye la instrucción de merge de 4c2e9aa."}
            </FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-wrap items-center gap-2">
            <Button
              disabled={offline || decided}
              onClick={() => {
                setDecided(true)
                toast.success("PR #88 aprobado · merge de 4c2e9aa en curso")
              }}
            >
              <GitPullRequestArrowIcon data-icon="inline-start" aria-hidden="true" />
              Aprobar PR
            </Button>
            <Button variant="outline" disabled={offline || decided}>
              Pedir cambios
            </Button>
          </FramePanel>
        </Frame>
        <InputGroup>
          <InputGroupTextarea rows={1} placeholder="Responder en el Thread" aria-label="Responder en el Thread" />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Enviar respuesta">
              <SendIcon aria-hidden="true" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </div>
    </div>
  )
}
