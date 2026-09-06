'use client'

import { useState } from 'react'
import Link from 'next/link'
import HeroTerminal from './components/HeroTerminal'
import HeroCTA from './components/HeroCTA'

interface ProviderItem {
  name: string
  tag: string
  category: 'frontier' | 'local' | 'fast' | 'oss'
  latency?: string
  badge?: string
}

export default function HomePage() {
  const [activeProviderCategory, setActiveProviderCategory] = useState<'all' | 'frontier' | 'local' | 'fast' | 'oss'>('all')
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null)
  const [activeArchStep, setActiveArchStep] = useState<number>(0)

  const tickerItems = [
    'Claude 3.7 Sonnet',
    'DeepSeek R1 Reasoning',
    'GPT-4o',
    'Gemini 2.0 Flash',
    'Llama 3.3 70B',
    'Qwen 2.5 Coder',
    'Mistral Large 2',
    'Ollama Local',
    'Groq LPU',
    'Model Context Protocol (MCP)',
    'AWS Bedrock',
    'Google Vertex AI',
    'Together AI',
    'OpenRouter',
    'Cerebras Fast Inference',
    'NVIDIA NIM',
    'vLLM Self-Hosted',
  ]

  const providers: ProviderItem[] = [
    { name: 'Anthropic', tag: 'Claude 3.7 / Sonnet', category: 'frontier', badge: 'Frontier Tier' },
    { name: 'DeepSeek', tag: 'V3 / R1 Reasoning', category: 'frontier', badge: 'Fast Reasoning' },
    { name: 'OpenAI', tag: 'GPT-4o / o3-mini', category: 'frontier', badge: 'Frontier Tier' },
    { name: 'Google Vertex', tag: 'Gemini 2.0 Flash', category: 'frontier', badge: '1M Context' },
    { name: 'Ollama', tag: 'Local Offline Models', category: 'local', badge: 'Air-Gapped' },
    { name: 'LM Studio', tag: 'Local Server API', category: 'local', badge: 'Zero Cloud' },
    { name: 'vLLM', tag: 'High-Throughput OSS', category: 'local', badge: 'Self-Hosted' },
    { name: 'Groq', tag: 'LPU Ultra-Low Latency', category: 'fast', latency: '<180ms', badge: 'Lightning' },
    { name: 'Cerebras', tag: 'Wafer-Scale Inference', category: 'fast', latency: '<220ms', badge: 'Lightning' },
    { name: 'SambaNova', tag: 'DataScale SN40L', category: 'fast', latency: '<250ms', badge: 'Fast Inference' },
    { name: 'Together AI', tag: 'Hosted Llama & Qwen', category: 'oss', badge: 'Hosted OSS' },
    { name: 'OpenRouter', tag: 'Multi-Model Fallback', category: 'oss', badge: 'Smart Router' },
    { name: 'Fireworks AI', tag: 'Optimized Serverless', category: 'oss', badge: 'Hosted OSS' },
    { name: 'AWS Bedrock', tag: 'Enterprise Claude & Titan', category: 'frontier', badge: 'Enterprise' },
    { name: 'Mistral', tag: 'Large 2 & Codestral', category: 'frontier', badge: 'Code Specialist' },
    { name: 'NVIDIA NIM', tag: 'Microservices on CUDA', category: 'local', badge: 'On-Prem' },
  ]

  const filteredProviders = activeProviderCategory === 'all'
    ? providers
    : providers.filter(p => p.category === activeProviderCategory)

  const testimonials = [
    {
      quote: "What sets Rayu apart from OpenCode and the rest of the open-source field is per-agent model assignment — Gemini on frontend, Claude Sonnet on backend, DeepSeek R1 running the orchestrator.",
      name: 'Ly Yeak Khai',
      role: 'CEO & Founder · Senior Software Engineer · Dockified',
      initials: 'LK',
      tag: 'Multi-Agent Routing',
    },
    {
      quote: "It's cool that Cambodia gets to own a tool like this, instead of just reaching for Claude Code every time. The local CLI performance is unbelievable.",
      name: 'Mengsry Mey',
      role: 'Senior Software Engineer · MRTJC',
      initials: 'MM',
      tag: 'Engineering Pride',
    },
    {
      quote: "Genuinely fun to use, and faster than Claude Code or OpenCode at getting to a good result. The deterministic AST diffs save us hours every sprint.",
      name: 'Khenchandara Pisey',
      role: 'Senior Web Developer',
      initials: 'KP',
      tag: 'Zero Regressions',
    },
    {
      quote: "It ships image and video generation built in, plus 600+ MCP tools, so our frontend engineers can stay inside one terminal for the whole development cycle.",
      name: 'SeavFou Eang',
      role: 'Software Engineering Student · CADT',
      initials: 'SE',
      tag: 'MCP Tooling',
    },
  ]

  const architectureSteps = [
    {
      num: '01',
      title: 'Context Engine & AST Indexing',
      desc: 'Rayu traverses your workspace, parses Tree-sitter AST nodes, indexes symbols, and filters gitignored files to assemble minimal, high-signal context without token bloat.',
      code: '$ rayu index --depth=full\n✓ 1,420 symbols indexed\n✓ Dependency graph cached\n✓ Git status: 3 staged, 1 modified',
    },
    {
      num: '02',
      title: 'Multi-Model Subagent Orchestrator',
      desc: 'Different tasks require different models. Rayu automatically dispatches deep logic to Claude Sonnet, fast reasoning to DeepSeek R1, and 1M log search to Gemini 2.0.',
      code: 'orchestrator.dispatch({\n  planner: "claude-3.7-sonnet",\n  code_search: "deepseek-r1",\n  large_context: "gemini-2.0-flash"\n})',
    },
    {
      num: '03',
      title: 'Deterministic Sandbox & Test Loops',
      desc: 'Agents execute commands in an isolated sandbox. If bun test or pytest fails, the agent captures the stderr stack trace and auto-heals the diff until tests pass green.',
      code: 'run_command("bun test src/auth.test.ts")\n✖ 1 failed (TokenExpiredError)\n→ agent.patch("src/auth.ts:47")\n✓ 18/18 tests passing (0.34s)',
    },
    {
      num: '04',
      title: 'AST-Aware Patch Generation',
      desc: 'Instead of hallucinating full-file overwrites, Rayu produces surgical unified diffs. Line replacements preserve indentation, comments, and project style guidelines.',
      code: '@@ -47,3 +47,4 @@\n- if (now > exp) return false\n+ const drift = 60 * 1000\n+ if (now > (exp + drift)) return false',
    },
  ]

  const faqs = [
    {
      q: 'How is Rayu different from Claude Code or Cursor CLI?',
      a: 'Rayu is completely multi-provider and model-agnostic. While Claude Code locks you into Anthropic and Cursor uses proprietary proxies, Rayu lets you bring your own keys (BYOK) for 20+ providers (including Claude 3.7, DeepSeek R1, GPT-4o) or run 100% offline with local Ollama models. Furthermore, Rayu natively supports 600+ Model Context Protocol (MCP) tools.',
    },
    {
      q: 'Does Rayu train on my private code or send telemetry?',
      a: 'No. Rayu has a strict zero-retention policy. When you run Rayu locally with BYOK or Ollama, your code is sent directly between your machine and your designated provider endpoint via TLS. No code or prompts are ever stored on Rayu servers or used for model training.',
    },
    {
      q: 'Can I use Rayu completely offline or air-gapped?',
      a: 'Yes. Rayu natively connects to local LLM engines like Ollama, LM Studio, and vLLM via localhost sockets. You can run completely air-gapped without an internet connection on your laptop or GPU workstation.',
    },
    {
      q: 'What is the Model Context Protocol (MCP) and how does it work?',
      a: 'MCP is an open standard created to connect AI agents with external tools and data sources. Rayu implements a full JSON-RPC 2.0 MCP client, allowing your agent to query Postgres, execute GitHub API calls, scrape pages with Puppeteer, and trigger custom internal CLI tools automatically.',
    },
    {
      q: 'How does billing work? Can I use it for free?',
      a: 'Rayu CLI is free and open-source under the MIT license when you bring your own API keys or run local models. For developers who prefer not to manage individual provider keys, the Rayu Hosted Gateway offers pay-as-you-go top-ups with Bakong KHQR and Stripe card checkout.',
    },
  ]

  return (
    <main className="w-full text-slate-100 overflow-hidden">
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'Rayu CLI',
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Cross-platform (macOS, Linux, Windows)',
            description: 'Multi-provider Agentic AI coding agent and CLI tool supporting 20+ LLM providers and 600+ MCP tools.',
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
          }),
        }}
      />

      {/* Ambient background glows */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-emerald-500/10 blur-[130px] rounded-full pointer-events-none -z-10" />
      <div className="absolute top-[800px] right-10 w-[500px] h-[300px] bg-sky-500/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-20 sm:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Hero Left Column */}
          <div className="lg:col-span-6 flex flex-col items-start space-y-6">
            {/* Engineering Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-400 shadow-[0_0_15px_rgba(0,255,136,0.12)]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>RAYU v0.1.0 // Multi-Provider Agentic AI Engine</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
              The Autonomous AI Coding Agent Built for{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 drop-shadow-[0_0_20px_rgba(0,255,136,0.3)]">
                Software Engineers.
              </span>
            </h1>

            {/* Subhead */}
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Connect any LLM, deploy self-healing multi-agent swarms, orchestrate 600+ MCP tools, and inspect deterministic diffs — right inside your terminal. Zero vendor lock-in. Zero code telemetry.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 w-full pt-2">
              <Link
                href="/plans"
                className="px-6 py-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-mono font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(0,255,136,0.35)] hover:shadow-[0_0_30px_rgba(0,255,136,0.5)] cursor-pointer"
              >
                <span>Start Building Free</span>
                <span>&rarr;</span>
              </Link>
              <Link
                href="/docs"
                className="px-6 py-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white border border-white/10 hover:border-white/20 font-mono font-medium text-sm sm:text-base flex items-center justify-center transition-all cursor-pointer"
              >
                Read Documentation
              </Link>
            </div>

            {/* One-line CLI Installer Box */}
            <div className="w-full pt-4">
              <HeroCTA />
            </div>
          </div>

          {/* Hero Right Column: Interactive Terminal */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end w-full">
            <HeroTerminal />
          </div>
        </div>
      </section>

      {/* Model Integration Ticker Strip */}
      <section className="w-full border-y border-white/[0.08] bg-[#040810]/70 py-4 overflow-hidden backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 mb-2 text-center">
          <span className="text-[11px] font-mono tracking-widest text-slate-500 uppercase">
            // Orchestrate Across 20+ Frontier &amp; Local Runtimes
          </span>
        </div>
        <div className="ticker-container">
          <div className="ticker-track flex items-center gap-8 py-1">
            {[...tickerItems, ...tickerItems, ...tickerItems].map((item, idx) => (
              <div
                key={idx}
                className="ticker-item shrink-0 flex items-center gap-2 text-xs sm:text-sm font-mono text-slate-300 hover:text-emerald-400 transition-colors"
              >
                <span className="text-emerald-400 text-xs">◈</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Engineering Telemetry / Stats */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/80 backdrop-blur-md hover:border-emerald-500/40 transition-all group">
            <div className="text-3xl sm:text-4xl font-extrabold font-mono text-emerald-400 group-hover:scale-105 transition-transform">
              20+
            </div>
            <div className="text-sm font-semibold text-white mt-1">Providers Supported</div>
            <div className="text-xs text-slate-400 mt-1 font-mono">Claude 3.7, DeepSeek, GPT-4o, Ollama</div>
          </div>

          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/80 backdrop-blur-md hover:border-emerald-500/40 transition-all group">
            <div className="text-3xl sm:text-4xl font-extrabold font-mono text-sky-400 group-hover:scale-105 transition-transform">
              600+
            </div>
            <div className="text-sm font-semibold text-white mt-1">MCP Tool Protocols</div>
            <div className="text-xs text-slate-400 mt-1 font-mono">Postgres, GitHub, Slack, Docker, AWS</div>
          </div>

          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/80 backdrop-blur-md hover:border-emerald-500/40 transition-all group">
            <div className="text-3xl sm:text-4xl font-extrabold font-mono text-purple-400 group-hover:scale-105 transition-transform">
              &lt;450ms
            </div>
            <div className="text-sm font-semibold text-white mt-1">First-Token Latency</div>
            <div className="text-xs text-slate-400 mt-1 font-mono">Ultra-low latency edge orchestration</div>
          </div>

          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/80 backdrop-blur-md hover:border-emerald-500/40 transition-all group">
            <div className="text-3xl sm:text-4xl font-extrabold font-mono text-amber-400 group-hover:scale-105 transition-transform">
              0%
            </div>
            <div className="text-sm font-semibold text-white mt-1">Code Retention</div>
            <div className="text-xs text-slate-400 mt-1 font-mono">Zero training telemetry &middot; 100% BYOK</div>
          </div>
        </div>
      </section>

      {/* Engineering Architecture: Under The Hood */}
      <section id="architecture" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.06]">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono mb-3">
            // ARCHITECTURAL SPECIFICATION
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Engineered for Deterministic Execution
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mt-3">
            How Rayu parses codebases, orchestrates specialized models, and applies verified diffs without hallucinating breaking regressions.
          </p>
        </div>

        {/* Architecture Pipeline Interactive Stepper */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Step Selector List */}
          <div className="lg:col-span-5 space-y-3">
            {architectureSteps.map((step, idx) => (
              <button
                key={step.num}
                type="button"
                onClick={() => setActiveArchStep(idx)}
                className={`w-full text-left p-5 rounded-xl border transition-all cursor-pointer ${
                  activeArchStep === idx
                    ? 'border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_20px_rgba(0,255,136,0.08)]'
                    : 'border-white/[0.06] bg-[#070c16]/60 hover:bg-white/[0.03] hover:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-emerald-400 font-bold">{step.num}</span>
                  {activeArchStep === idx && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      Active Stage
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-white mt-1">{step.title}</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">{step.desc}</p>
              </button>
            ))}
          </div>

          {/* Active Step Code / Terminal Inspector */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-[#050912] shadow-2xl overflow-hidden font-mono text-xs sm:text-sm">
              <div className="px-4 py-3 bg-[#030509] border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                  <span className="ml-2 text-slate-500 text-xs">
                    pipeline/{architectureSteps[activeArchStep].num.toLowerCase()}_execution.log
                  </span>
                </div>
                <span className="text-emerald-400 text-xs font-semibold">STAGE VERIFIED</span>
              </div>
              <div className="p-6 bg-[#040810] overflow-x-auto min-h-[260px] flex flex-col justify-between">
                <div>
                  <div className="text-slate-500 text-xs mb-3">
                    // Stage {architectureSteps[activeArchStep].num}: {architectureSteps[activeArchStep].title}
                  </div>
                  <pre className="text-slate-200 leading-relaxed whitespace-pre font-mono text-xs sm:text-sm">
                    {architectureSteps[activeArchStep].code}
                  </pre>
                </div>
                <div className="pt-4 mt-6 border-t border-white/[0.06] text-xs text-slate-400 flex items-center justify-between">
                  <span>State: Deterministic &middot; Zero Hallucination Gate</span>
                  <span className="text-emerald-400 font-semibold">Pass 100%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Developer Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.06]">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono mb-3">
            // CAPABILITIES
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Built for Terminal Warriors &amp; Senior Engineers
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mt-3">
            Every feature designed to eliminate context-switching and accelerate your delivery cycle.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/70 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-emerald-400 font-bold">01 / MULTI-PROVIDER</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-300">
                  /model
                </span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Multi-Model Hot Swapping</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Switch between Claude 3.7, DeepSeek R1, GPT-4o, and Gemini mid-task without resetting context. Bring your own keys or use Rayu-hosted credits.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] font-mono text-xs text-slate-500">
              <code>$ rayu /model deepseek-r1</code>
            </div>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/70 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-emerald-400 font-bold">02 / PROTOCOL</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-purple-500/10 text-purple-300">
                  600+ Tools
                </span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Model Context Protocol (MCP)</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Native JSON-RPC client for Model Context Protocol servers. Connect databases (Postgres, Redis), GitHub PRs, cloud providers, and browser automation.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] font-mono text-xs text-slate-500">
              <code>mcp.call(&quot;postgres/query&quot;)</code>
            </div>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/70 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-emerald-400 font-bold">03 / SWARMS</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-sky-500/10 text-sky-300">
                  Parallel Agents
                </span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Parallel Agent Swarms</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Spawn subagents that work concurrently on frontend UI, backend endpoints, and test suites with shared memory and conflict resolution.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] font-mono text-xs text-slate-500">
              <code>$ rayu spawn --agents=3</code>
            </div>
          </div>

          {/* Card 4 */}
          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/70 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-emerald-400 font-bold">04 / TEST LOOPS</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-300">
                  Auto-Healing
                </span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Self-Healing Test Cycles</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Runs pytest, bun test, or cargo test automatically. Captures compiler errors, diagnoses failures, and patches code until all tests pass 100%.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] font-mono text-xs text-slate-500">
              <code>✓ 47 tests passed in 0.8s</code>
            </div>
          </div>

          {/* Card 5 */}
          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/70 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-emerald-400 font-bold">05 / PRIVACY</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-500/10 text-amber-300">
                  Air-Gapped
                </span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Local &amp; Air-Gapped Modes</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Run 100% offline with local Ollama, LM Studio, or vLLM instances. No proprietary code ever touches a public cloud server.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] font-mono text-xs text-slate-500">
              <code>$ rayu /connect ollama</code>
            </div>
          </div>

          {/* Card 6 */}
          <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#070c16]/70 hover:border-emerald-500/40 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-emerald-400 font-bold">06 / MEMORY</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-rose-500/10 text-rose-300">
                  Stateful
                </span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Persistent Workspace Memory</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Rayu records project architecture rules, custom linters, and past bug resolutions in local memory files, retaining context across team sessions.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] font-mono text-xs text-slate-500">
              <code>.rayu/memory.sqlite cached</code>
            </div>
          </div>
        </div>
      </section>

      {/* Head-to-Head Benchmark Matrix */}
      <section id="benchmarks" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.06]">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono mb-3">
            // BENCHMARK COMPARISON
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Why Rayu Outperforms Traditional CLI Agents
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mt-3">
            Engineered from bare metal for zero lock-in, extreme speed, and full Model Context Protocol standard compliance.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="w-full overflow-x-auto rounded-2xl border border-white/10 bg-[#070c16]/90 shadow-2xl">
          <table className="w-full text-left text-xs sm:text-sm font-mono border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-white/10 bg-[#03060a]">
                <th className="p-4 sm:p-5 text-slate-400 font-semibold">Capability / Metric</th>
                <th className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/10 border-x border-emerald-500/20">
                  ◈ RAYU CLI
                </th>
                <th className="p-4 sm:p-5 text-slate-300">Claude Code</th>
                <th className="p-4 sm:p-5 text-slate-300">OpenCode</th>
                <th className="p-4 sm:p-5 text-slate-300">Cursor CLI</th>
                <th className="p-4 sm:p-5 text-slate-300">GitHub Copilot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              <tr>
                <td className="p-4 sm:p-5 text-white font-medium">Response Latency</td>
                <td className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/5 border-x border-emerald-500/20">
                  &lt;450ms (Edge Route)
                </td>
                <td className="p-4 sm:p-5 text-slate-400">~3&ndash;6s</td>
                <td className="p-4 sm:p-5 text-slate-400">~4&ndash;8s</td>
                <td className="p-4 sm:p-5 text-slate-400">~2&ndash;4s</td>
                <td className="p-4 sm:p-5 text-slate-400">~1&ndash;3s</td>
              </tr>
              <tr>
                <td className="p-4 sm:p-5 text-white font-medium">Multi-Provider BYOK</td>
                <td className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/5 border-x border-emerald-500/20">
                  20+ Providers &amp; OSS
                </td>
                <td className="p-4 sm:p-5 text-red-400">Anthropic Only</td>
                <td className="p-4 sm:p-5 text-amber-400">Limited (3-4)</td>
                <td className="p-4 sm:p-5 text-red-400">Proprietary Proxy</td>
                <td className="p-4 sm:p-5 text-red-400">OpenAI / Claude Only</td>
              </tr>
              <tr>
                <td className="p-4 sm:p-5 text-white font-medium">Local / Air-Gapped Models</td>
                <td className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/5 border-x border-emerald-500/20">
                  Native (Ollama / vLLM)
                </td>
                <td className="p-4 sm:p-5 text-red-400">No (Cloud only)</td>
                <td className="p-4 sm:p-5 text-amber-400">Experimental</td>
                <td className="p-4 sm:p-5 text-red-400">No (Cloud only)</td>
                <td className="p-4 sm:p-5 text-red-400">No (Cloud only)</td>
              </tr>
              <tr>
                <td className="p-4 sm:p-5 text-white font-medium">600+ MCP Tools</td>
                <td className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/5 border-x border-emerald-500/20">
                  Native JSON-RPC 2.0
                </td>
                <td className="p-4 sm:p-5 text-amber-400">Partial</td>
                <td className="p-4 sm:p-5 text-red-400">None</td>
                <td className="p-4 sm:p-5 text-amber-400">Partial</td>
                <td className="p-4 sm:p-5 text-red-400">None</td>
              </tr>
              <tr>
                <td className="p-4 sm:p-5 text-white font-medium">Parallel Agent Swarms</td>
                <td className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/5 border-x border-emerald-500/20">
                  Native Orchestration
                </td>
                <td className="p-4 sm:p-5 text-red-400">Single Thread</td>
                <td className="p-4 sm:p-5 text-red-400">Single Thread</td>
                <td className="p-4 sm:p-5 text-red-400">Single Thread</td>
                <td className="p-4 sm:p-5 text-red-400">Single Thread</td>
              </tr>
              <tr>
                <td className="p-4 sm:p-5 text-white font-medium">Telemetry &amp; Privacy</td>
                <td className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/5 border-x border-emerald-500/20">
                  Zero Code Retention
                </td>
                <td className="p-4 sm:p-5 text-amber-400">Cloud Dependent</td>
                <td className="p-4 sm:p-5 text-emerald-400">Private</td>
                <td className="p-4 sm:p-5 text-amber-400">Cloud Telemetry</td>
                <td className="p-4 sm:p-5 text-red-400">Code Telemetry</td>
              </tr>
              <tr>
                <td className="p-4 sm:p-5 text-white font-medium">Core Licensing</td>
                <td className="p-4 sm:p-5 text-emerald-400 font-bold bg-emerald-500/5 border-x border-emerald-500/20">
                  MIT Open Source
                </td>
                <td className="p-4 sm:p-5 text-red-400">Proprietary Closed</td>
                <td className="p-4 sm:p-5 text-emerald-400">Open Source</td>
                <td className="p-4 sm:p-5 text-red-400">Proprietary Closed</td>
                <td className="p-4 sm:p-5 text-red-400">Proprietary Closed</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Provider Ecosystem & Filterable Directory */}
      <section id="models" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.06]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono mb-3">
              // SUPPORTED RUNTIMES
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              One Unified CLI. Every Model You Trust.
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2 max-w-xl">
              Bring your personal API keys, connect to local hardware, or use Rayu-hosted gateway credits.
            </p>
          </div>

          {/* Filter Categories */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#080d17] border border-white/[0.08] font-mono text-xs">
            {(
              [
                ['all', 'All Providers'],
                ['frontier', 'Frontier LLMs'],
                ['local', 'Local & Air-Gapped'],
                ['fast', 'Fast Inference'],
                ['oss', 'Hosted OSS'],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveProviderCategory(cat)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeProviderCategory === cat
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(0,255,136,0.3)]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Provider Chips Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProviders.map((p) => (
            <div
              key={p.name}
              className="p-4 rounded-xl border border-white/[0.08] bg-[#070c16]/80 hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(0,255,136,0.6)]" />
                <div>
                  <div className="font-mono font-bold text-sm text-white">{p.name}</div>
                  <div className="text-xs text-slate-400 font-mono">{p.tag}</div>
                </div>
              </div>
              <div className="text-right">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] text-slate-300 border border-white/[0.06]">
                  {p.badge}
                </span>
                {p.latency && (
                  <div className="text-[10px] font-mono text-emerald-400 mt-1">{p.latency}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Developer Social Proof & Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.06]">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono mb-3">
            // TESTIMONIALS
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Built &amp; Praised by Real Software Engineers
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mt-3">
            Real feedback from engineering leaders, founders, and students who ship code with Rayu CLI every day.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="p-6 sm:p-8 rounded-2xl border border-white/[0.08] bg-[#070c16]/80 flex flex-col justify-between hover:border-emerald-500/40 transition-all relative overflow-hidden group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-emerald-400 text-sm">
                    <span>★</span><span>★</span><span>★</span><span>★</span><span>★</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    ◈ {t.tag}
                  </span>
                </div>
                <p className="text-slate-200 text-base sm:text-lg leading-relaxed italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3.5 pt-6 mt-6 border-t border-white/[0.06]">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-mono font-bold text-sm">
                  {t.initials}
                </div>
                <div>
                  <div className="font-bold text-white text-sm sm:text-base">{t.name}</div>
                  <div className="text-xs text-slate-400">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Developer FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-white/[0.06]">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono mb-3">
            // FAQ &amp; SPECS
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-slate-400 text-sm sm:text-base mt-2">
            Technical specifics for developers integrating Rayu into their workflows.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-white/[0.08] bg-[#070c16]/70 overflow-hidden transition-all"
            >
              <button
                type="button"
                onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                className="w-full text-left p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
              >
                <span className="font-bold text-sm sm:text-base text-white">{faq.q}</span>
                <span className="text-emerald-400 font-mono text-lg shrink-0">
                  {expandedFaq === idx ? '−' : '+'}
                </span>
              </button>
              {expandedFaq === idx && (
                <div className="px-5 pb-5 pt-1 text-sm text-slate-400 leading-relaxed border-t border-white/[0.04]">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Developer Call To Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="relative rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-[#081220] via-[#050b14] to-[#03060a] p-8 sm:p-14 lg:p-20 text-center overflow-hidden shadow-[0_0_50px_rgba(0,255,136,0.1)]">
          {/* Radial glow */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-emerald-500/20 blur-3xl rounded-full pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>READY TO REVOLUTIONIZE YOUR WORKFLOW</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
              Your Next Pull Request is One Command Away.
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Install the pre-bundled standalone binary in seconds. Bring your own model keys or explore Rayu hosted credits with zero commitment.
            </p>

            <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/plans"
                className="px-8 py-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-mono font-bold text-sm sm:text-base shadow-[0_0_25px_rgba(0,255,136,0.4)] transition-all cursor-pointer"
              >
                Start Building Free &rarr;
              </Link>
              <Link
                href="/docs"
                className="px-8 py-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10 font-mono font-medium text-sm sm:text-base transition-all cursor-pointer"
              >
                Read CLI Documentation
              </Link>
            </div>

            <div className="pt-6 text-xs font-mono text-slate-500 flex items-center justify-center gap-4">
              <span>Open Source MIT</span>
              <span>&bull;</span>
              <span>macOS, Linux &amp; Windows</span>
              <span>&bull;</span>
              <span>Node Bundled</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
