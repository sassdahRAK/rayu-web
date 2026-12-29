/**
 * Khmer copy for the /product family: catalog blurbs and installer notes that
 * originate in `lib/installProducts.ts` / the installer catalogs. Product and
 * operating-system names stay Latin; only the surrounding prose is translated.
 */
import type { InstallOs } from '@/lib/installOs'
import type { ProductId } from '@/lib/installProducts'

export interface ProductTextKm {
  name: string
  eyebrow: string
  oneLiner: string
  blurb: string
  platforms: string
}

export const PRODUCT_TEXT_KM: Record<ProductId, ProductTextKm> = {
  cli: {
    name: 'Rayu CLI',
    eyebrow: 'បន្ទាត់ពាក្យបញ្ជា · v3 Rust · macOS, Linux, Windows',
    oneLiner: 'binary native តែមួយ មិនត្រូវការ Node.js។',
    blurb:
      'binary native តែមួយដែលមិនពឹងផ្អែកលើ Node.js និងមានការធ្វើបច្ចុប្បន្នភាពដែលបានផ្ទៀងផ្ទាត់ SHA-256។ ភ្នាក់ងារតែមួយដំណើរការក្នុងផ្ទាំងបញ្ជារបស់អ្នក តាម SSH ឬ headless ក្នុង CI។',
    platforms: 'macOS · Linux · Windows',
  },
  vscode: {
    name: 'ផ្នែកបន្ថែម VS Code',
    eyebrow: 'Editor · RayuCode.rayucode · Marketplace',
    oneLiner: 'ភ្នាក់ងារដូចគ្នានៅក្នុងកម្មវិធីនិពន្ធរបស់អ្នក។',
    blurb:
      'ភ្នាក់ងារដូចគ្នានៅក្នុង Visual Studio Code៖ ផ្ទាំងជជែក ប្រវត្តិសម័យ ទិដ្ឋភាព diff ដើមរបស់កម្មវិធីនិពន្ធ និងរាល់ពាក្យបញ្ជា slash ដែល CLI មាន។ វាចូលគណនីដោយឡែកពី CLI។',
    platforms: 'VS Code 1.106+ · macOS · Linux · Windows',
  },
  desktop: {
    name: 'RayuCode Desktop',
    eyebrow: 'កម្មវិធីលើកុំព្យូទ័រ · macOS, Linux, Windows',
    oneLiner: 'កន្លែងធ្វើការដែលមានប្រព័ន្ធដំណើរការភ្ជាប់មកស្រាប់។',
    blurb:
      'កន្លែងការងារឯករាជ្យដែលមានប្រព័ន្ធដំណើរការ Rust ដែលបានផ្ទៀងផ្ទាត់ភ្ជាប់មកស្រាប់ ដូច្នេះមិនចាំបាច់រៀបចំ Node.js ឬប្រព័ន្ធដំណើរការដោយឡែកទេ។ ដំឡើងពីស្គ្រីបខាងក្រោម ឬជ្រើសរើសកញ្ចប់ native ពី GitHub Releases។',
    platforms: 'macOS · Linux · Windows',
  },
  studio: {
    name: 'Rayu Studio',
    eyebrow: 'កម្មវិធីរុករក · studio.rayucode.com · មិនចាំបាច់ដំឡើង',
    oneLiner: 'Rayu ក្នុងកម្មវិធីរុករក មិនចាំបាច់ដំឡើង។',
    blurb:
      'ដំណើរការក្នុងកម្មវិធីរុករករបស់អ្នកជាមួយគណនី Rayu និងឥណទានរបស់អ្នក។ ភ្ជាប់សម័យ CLI ឬ VS Code ដែលអ្នកកំពុងដំណើរការស្រាប់ ហើយគ្រប់គ្រងវាពីកម្មវិធីរុករក។',
    platforms: 'កម្មវិធីរុករកទំនើបណាមួយ · មិនចាំបាច់ដំឡើង',
  },
}

export const PRODUCT_BADGE_KM: Record<string, string> = {
  Recommended: 'បានណែនាំ',
  Legacy: 'ជំនាន់ចាស់',
}

export function productBadgeKm(label: string): string {
  return PRODUCT_BADGE_KM[label] ?? label
}

export const CLI_INSTALL_NOTE_KM: Record<InstallOs, string> = {
  macos:
    'binary Rust ឯករាជ្យ។ ដំឡើងទៅ ~/.local/bin ដោយមិនចាំបាច់ប្រើ sudo។',
  linux:
    'binary Rust ឯករាជ្យ។ ដំឡើងទៅ ~/.local/bin ដោយមិនចាំបាច់ប្រើ sudo។',
  windows:
    'ប្រើ Windows PowerShell 5.1 ឬ PowerShell 7។ ដំឡើងទៅ %LOCALAPPDATA%\\rayu\\bin ដោយមិនចាំបាច់មានសិទ្ធិ admin។',
}

export const DESKTOP_INSTALL_NOTE_KM: Record<InstallOs, string> = {
  macos:
    'កម្មវិធីដំឡើងពិនិត្យ checksum SHA-256 ហើយបន្ថែម RayuCode ទៅថត Applications របស់អ្នក។ បន្ទាប់មកវាសម្អាតស្លាក quarantine របស់ macOS។',
  linux:
    'ដំឡើង AppImage ដែលបានផ្ទៀងផ្ទាត់ បូក desktop entry (គ្មាន sudo)។ បន្ថែម -s -- --format tar.gz, deb, ឬ rpm សម្រាប់ archive ចល័ត ឬកញ្ចប់ native។',
  windows:
    'ទាញយក NSIS setup .exe (ឬ .zip ចល័តជាមួយ -Portable) ផ្ទៀងផ្ទាត់ SHA-256 ធៀបនឹង SHA256SUMS ហើយដំឡើង។',
}
