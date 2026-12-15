import { Metadata } from 'next'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Documentation',
  description:
    'RayuCode v3 documentation: install the CLI, Desktop app, and VS Code extension, sign in, script headless runs, and configure hooks, MCP servers, and subagents.',
  openGraph: {
    title: 'Documentation | Rayu',
    description:
      'RayuCode v3 documentation: install the CLI, Desktop app, and VS Code extension, sign in, script headless runs, and configure hooks, MCP servers, and subagents.',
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
