import { useState } from 'react'
import { Dialog, toast } from '../ui'
import { Icon } from '../icons'
import { S, stopSession, sessionMinutes, setItemState, itemXp } from '../store'
import { itemById, mmss, type Item } from '../data'

/** Brief §4: JJ confirms the minutes when he marks an item done while a timer runs.
 *  Shared by the Module page and Home's Today's plan. */
export function ConfirmMinutesDialog({ item, onClose, onDone }: { item: Item | null; onClose: () => void; onDone?: (it: Item) => void }) {
  return <Dialog open={!!item} title="How long did it take?" onClose={onClose}>{item && <Body key={item.id} item={item} onClose={onClose} onDone={onDone} />}</Dialog>
}

function Body({ item, onClose, onDone }: { item: Item; onClose: () => void; onDone?: (it: Item) => void }) {
  const a = S.settings.activeSession
  const own = !!a && a.itemId === item.id
  const other = a && !own ? itemById.get(a.itemId) : undefined
  const [minutes, setMinutes] = useState(own ? sessionMinutes() : 0)
  return (
    <form className="stack" onSubmit={async (e) => {
      e.preventDefault()
      const m = Math.max(0, Math.round(minutes))
      // the running timer belongs to this item: stop it and save these minutes. Another item's timer keeps running.
      if (own) await stopSession(m > 0, m || undefined)
      await setItemState(item.id, 'done', m)
      toast(`+${itemXp(item)} XP · ${m} min logged`)
      onClose(); onDone?.(item)
    }}>
      <p className="muted">{item.title}{item.lengthSec ? ` · video ${mmss(item.lengthSec)}` : ''}</p>
      {other && <p className="muted sm">The running timer is for “{other.title}”. It keeps running.</p>}
      <label className="field"><span>Minutes spent{own ? ` (timer says ${sessionMinutes()})` : ''}</span><input type="number" inputMode="numeric" min={0} max={600} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
      <div className="row gap8 end"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn p" type="submit"><Icon n="check" />Mark done</button></div>
    </form>
  )
}

/** true when Done should ask for minutes: any timer is running */
export const needsConfirm = () => !!S.settings.activeSession
