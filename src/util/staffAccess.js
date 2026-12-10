import axios from 'axios'

let userGroups = []
let userGroupsLoaded = false
let userGroupsPromise = null
let userGroupsAuthContext = null
let userGroupsRequest = 0

function normalizeGroups (groups) {
  return Array.isArray(groups) ? groups.map(group => String(group)) : []
}

function currentAuthContext () {
  // Keep only the current request context in memory; never persist credentials.
  return axios.defaults?.headers?.common?.Authorization || ''
}

function cachedUserGroups () {
  if (userGroupsAuthContext !== currentAuthContext()) {
    userGroupsAuthContext = currentAuthContext()
    userGroups = []
    userGroupsLoaded = false
    userGroupsPromise = null
    userGroupsRequest++
  }
  return userGroups
}

export async function loadUserGroups ({ force = false } = {}) {
  cachedUserGroups()
  // The app shell and a setup page can both request groups on the same navigation.
  if (userGroupsPromise) return userGroupsPromise
  if (userGroupsLoaded && !force) return userGroups

  const authContext = userGroupsAuthContext
  const requestId = ++userGroupsRequest
  const isCurrent = () => authContext === currentAuthContext() && requestId === userGroupsRequest
  userGroupsPromise = axios.get('/user-groups/')
    .then(res => {
      if (!isCurrent()) return []
      userGroups = normalizeGroups(res.data?.groups)
      userGroupsLoaded = true
      return userGroups
    })
    .catch(error => {
      if (!isCurrent()) return []
      userGroups = []
      userGroupsLoaded = false
      throw error
    })
    .finally(() => {
      if (isCurrent()) userGroupsPromise = null
    })

  return userGroupsPromise
}

export function isTester ({ groups = cachedUserGroups() } = {}) {
  return normalizeGroups(groups).includes('tester')
}

export const EXTENDED_RECORDING_LIMIT_SECONDS = 30 * 60

export function canExtendRecording ({ groups = cachedUserGroups() } = {}) {
  return normalizeGroups(groups).includes('extend-record')
}

export function canShowLidarToggle ({ groups } = {}) {
  return isTester({ groups }) || canExtendRecording({ groups })
}
