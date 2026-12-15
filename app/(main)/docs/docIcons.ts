import {
  AudioLines, BookOpen, Binary, Calculator, CodeXml, CreditCard, Cpu, Download, Gauge, Globe, Image as ImageIcon,
  KeyRound, LifeBuoy, Lock, Monitor, Network, PlugZap, Rocket, Send, Server, Settings2, ShieldCheck, SquareSlash,
  SquareTerminal, Workflow, type LucideIcon,
} from 'lucide-react'
import type { DocIcon } from './docsNav'

/** Lucide icon for each docs page icon name, shared by the sidebar and search. */
export const ICONS: Record<DocIcon, LucideIcon> = {
  book: BookOpen, download: Download, rocket: Rocket, plug: PlugZap, cpu: Cpu, settings: Settings2,
  terminal: SquareTerminal, slash: SquareSlash, network: Network, workflow: Workflow, image: ImageIcon,
  code: CodeXml, send: Send, key: KeyRound, credit: CreditCard, gauge: Gauge, calculator: Calculator,
  shield: ShieldCheck, life: LifeBuoy, binary: Binary, server: Server, audio: AudioLines,
  monitor: Monitor, globe: Globe, lock: Lock,
}
