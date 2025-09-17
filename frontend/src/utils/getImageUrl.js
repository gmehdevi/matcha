import { authStore } from '../store/auth'

export async function getImageUrl(url) {
  console.log("FHAHAHA", url);


  if (!url) return ''
  if (!isBackendUrl(url)) return url

  console.log("It's a backend url")

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${authStore.token}`
      }
    })
    console.log("RESS", res);
    if (!res.ok) throw new Error('Failed to fetch image')
    const blob = await res.blob()
    return URL.createObjectURL(blob)
  } catch (e) {
    console.error('Image fetch failed:', e)
    return ''
  }
}

function isBackendUrl(url) {
  return url.startsWith(import.meta.env.VITE_API_URL)
}
