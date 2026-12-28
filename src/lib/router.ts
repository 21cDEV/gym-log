import { useEffect, useState } from 'react'

export function useHashPath(): string[] {
  const read = () => (window.location.hash.replace(/^#\/?/, '') || 'dashboard').split('/').map(decodeURIComponent)
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => {
      setPath(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}

export const navigate = (path: string) => {
  window.location.hash = `#/${path}`
}
