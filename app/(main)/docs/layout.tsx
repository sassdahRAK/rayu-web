import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Documentation',
  description:
    'RayuCode v3 documentation: install the native CLI, sign in, run the agent, script it headless, configure hooks, MCP servers, and swarm workers.',
  openGraph: {
    title: 'Documentation | Rayu',
    description:
      'RayuCode v3 documentation: install the native CLI, sign in, run the agent, script it headless, configure hooks, MCP servers, and swarm workers.',
    url: 'https://rayucode.com/docs',
  },
  alternates: {
    canonical: 'https://rayucode.com/docs',
  },
}

export default function DocsLayoutWrapper({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
