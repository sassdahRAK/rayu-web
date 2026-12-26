import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata({
  title: 'Install RayuCode: desktop app, terminal and VS Code',
  description:
    'Install RayuCode on macOS, Linux or Windows. Get the RayuCode Desktop app, the program for the terminal (one curl command, or PowerShell irm for Windows), and the VS Code extension — or open Rayu Studio in your browser with no install at all.',
  path: '/download',
  fullTitle: true,
})

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return children
}
