declare module 'react-window' {
  import { ComponentType, ReactNode, Ref } from 'react'
  export interface ListChildComponentProps {
    index: number
    style: React.CSSProperties
    data?: any
  }
  export interface FixedSizeListProps {
    children: ComponentType<ListChildComponentProps>
    className?: string
    direction?: 'ltr' | 'rtl'
    height: number | string
    initialScrollOffset?: number
    innerRef?: Ref<any>
    itemCount: number
    itemData?: any
    itemKey?: (index: number, data: any) => any
    itemSize: number
    layout?: 'horizontal' | 'vertical'
    onItemsRendered?: (props: any) => void
    onScroll?: (props: any) => void
    outerRef?: Ref<any>
    overscanCount?: number
    style?: React.CSSProperties
    useIsScrolling?: boolean
    width: number | string
  }
  export class FixedSizeList extends React.Component<FixedSizeListProps> {}
  export class VariableSizeList extends React.Component<FixedSizeListProps & { itemSize: (index: number) => number }> {}
  export interface FixedSizeGridProps {
    children: ComponentType<any>
    columnCount: number
    columnWidth: number | ((index: number) => number)
    height: number
    rowCount: number
    rowHeight: number | ((index: number) => number)
    width: number
    [key: string]: any
  }
  export class FixedSizeGrid extends React.Component<FixedSizeGridProps> {}
  export class VariableSizeGrid extends React.Component<FixedSizeGridProps> {}
  export function areEqual(prevProps: any, nextProps: any): boolean
  export function shouldComponentUpdate(nextProps: any, nextState: any): boolean
}
