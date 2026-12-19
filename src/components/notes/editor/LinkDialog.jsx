import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function LinkDialog({ editor, open, onOpenChange, t }) {
  const [url, setUrl] = useState('')

  const close = () => {
    setUrl('')
    onOpenChange(false)
  }

  const apply = () => {
    const href = url.trim()
    if (href) editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    close()
  }

  return (
    <Dialog open={open} onOpenChange={next => (next ? onOpenChange(true) : close())}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t.notesAddLink}</DialogTitle>
        </DialogHeader>
        <Input value={url} placeholder="https://" autoFocus
          onChange={e => setUrl(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') apply() }} />
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={close}>{t.cancel}</Button>
          <Button className="rounded-full" onClick={apply}>{t.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
