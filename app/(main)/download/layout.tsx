import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Install Rayu — Desktop, CLI & VS Code',
  description:
    'Install Rayu on macOS, Linux or Windows. Get the RayuCode Desktop app, the Rayu CLI (one curl command, or PowerShell irm for Windows), and the VS Code extension — or open Rayu Studio in your browser with no install at all.',
  openGraph: {
    title: 'Install Rayu — Desktop, CLI & VS Code',
    description:
      'Every Rayu surface in one place: the Desktop app, the Rust CLI with macOS/Linux/Windows one-liners (PowerShell on Windows), the VS Code extension, and Rayu Studio in the browser.',
    url: 'https://rayucode.com/download',
  },
  alternates: {
    canonical: 'https://rayucode.com/download',
  },
}

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return children
}
