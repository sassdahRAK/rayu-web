import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Install Rayu — CLI & VS Code Extension',
  description:
    'Install Rayu in seconds. One-click the VS Code extension straight into your editor, or grab the standalone CLI binary for macOS, Linux, and Windows.',
  openGraph: {
    title: 'Install Rayu — CLI & VS Code Extension',
    description:
      'Install Rayu in seconds. One-click the VS Code extension straight into your editor, or grab the standalone CLI binary.',
    url: 'https://rayucode.com/download',
  },
  alternates: {
    canonical: 'https://rayucode.com/download',
  },
}

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return children
}