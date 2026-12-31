import '../public/brand/brand.css'
import './shell.css'
import './overview.css'
import './library.css'
import './examples.css'

export const metadata = {
  title: 'RayuCode Design System Preview',
  description:
    'Local preview of the RayuCode design system: shell, overview, library and examples.',
  icons: {
    icon: [{ url: '/brand/Fox.svg', type: 'image/svg+xml' }],
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
