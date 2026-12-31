import { CreditCard, Download, Laptop, ReceiptText, Settings, Wallet, type LucideIcon } from 'lucide-react'
import type { AccountMenuGroup, AccountMenuKey } from '@/lib/siteNav'
import type { ChromeText } from './relayLang'

/** Localized presentation for the account menu and drawer account block. */
export function accountLook(text: ChromeText): Record<AccountMenuKey, { label: string; Icon: LucideIcon }> {
  return {
    subscription: { label: text.mySubscription, Icon: CreditCard },
    credits: { label: text.credits, Icon: Wallet },
    billing: { label: text.billingInvoices, Icon: ReceiptText },
    settings: { label: text.settings, Icon: Settings },
    apps: { label: text.signedInApps, Icon: Laptop },
    download: { label: text.download, Icon: Download },
  }
}

export const ACCOUNT_GROUP_TITLE: Record<AccountMenuGroup, (text: ChromeText) => string> = {
  billing: (text) => text.subscriptionAndBilling,
  account: (text) => text.account,
}
