import { authStore } from '../store/auth'

export async function getImageUrl(url) {
  if (!url) return ''
  if (!isBackendUrl(url)) return url

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${authStore.token}`
      }
    })
    if (!res.ok) throw new Error('Failed to fetch image')
    const blob = await res.blob()
    return URL.createObjectURL(blob)
  } catch (e) {
    return url
  }
}

function isBackendUrl(url) {
  return url.startsWith(import.meta.env.VITE_API_URL)
}
