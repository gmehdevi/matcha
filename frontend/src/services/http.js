import axios from 'axios'
import { errorStore } from '../store/errors'
import { authStore } from '../store/auth'

const isProd = import.meta.env.PROD

axios.interceptors.request.use((config) => {
  if (!config.headers) config.headers = {}
  if (authStore.token) {
    config.headers.Authorization = `Bearer ${authStore.token}`
  }
  return config
})

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const apiMsg = error?.response?.data?.message || error?.message

    let friendly = 'Something went wrong. Please try again.'
    if (status === 400) friendly = 'Invalid input. Please check your data.'
    else if (status === 401 || status === 403) friendly = 'You need to sign in to continue.'
    else if (status === 409) friendly = 'Already exists. Please use a different value.'
    else if (status === 413) friendly = 'File too large. Please upload a smaller file.'
    else if (status === 429) friendly = 'Too many requests. Please wait and try again.'
    else if (status >= 500) friendly = 'Server is unavailable. Please try again later.'

    errorStore.set(friendly || apiMsg)

    if (!isProd) {
      console.error('HTTP error', { status, apiMsg })
    }
    return Promise.reject(error)
  }
)
