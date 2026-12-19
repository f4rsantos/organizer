import { useState } from 'react'

export function useExitingValue(value) {
  const [kept, setKept] = useState(value)
  if (value != null && value !== kept) setKept(value)
  return {
    value: value ?? kept,
    open: value != null,
    onExitComplete: isOpen => { if (!isOpen) setKept(null) },
  }
}
