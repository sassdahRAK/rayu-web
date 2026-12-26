import { pageMetadata } from '@/lib/pageMetadata'

export const revalidate = 300

export const metadata = pageMetadata({
  title: 'Documentation',
  description:
    'RayuCode v3 documentation: install the CLI, Desktop app, and VS Code extension, sign in, script headless runs, and configure hooks, MCP servers, and subagents.',
  path: '/docs',
})

export default function DocsLayoutWrapper({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
