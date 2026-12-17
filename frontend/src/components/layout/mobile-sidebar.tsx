import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'

import { SidebarBrand, SidebarNav } from './sidebar'

type MobileSidebarProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MobileSidebar({ open, onOpenChange }: MobileSidebarProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 gap-2 bg-sidebar/95 px-0 py-2 backdrop-blur-xl">
        <SheetHeader className="p-0">
          <SheetTitle className="sr-only">Навигация</SheetTitle>
        </SheetHeader>
        <SidebarBrand />
        <SidebarNav onNavigate={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  )
}
