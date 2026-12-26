import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata({
  title: 'Changelog',
  description:
    'What is new in RayuCode: features, fixes and improvements of the terminal program, the desktop app and the VS Code extension.',
  path: '/changelog',
})

export default function ChangelogLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
