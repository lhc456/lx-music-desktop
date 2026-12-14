import { DATA_KEYS, LIST_IDS } from '@common/constants'
import { WIN_MAIN_RENDERER_EVENT_NAME } from '@common/ipcNames'
import { rendererInvoke, rendererSend } from '@common/rendererIpc'
import { filterMusicList } from '@common/utils/tools'
import { listMusicOverwrite, setMusicList } from './listManage/action'
import { allMusicList } from './listManage/state'

export const RECENT_PLAY_LIMIT = 200
let loadingList: Promise<LX.Music.MusicInfo[]> | undefined

export const getRecentPlays = async() => {
  const cached = allMusicList.get(LIST_IDS.RECENT)
  if (cached) return cached
  loadingList ??= rendererInvoke<string, LX.Music.MusicInfo[] | undefined>(
    WIN_MAIN_RENDERER_EVENT_NAME.get_data,
    DATA_KEYS.recentPlays,
  ).then(saved => {
    const list = Array.isArray(saved) ? filterMusicList(saved.filter(track => track?.meta)) : []
    return setMusicList(LIST_IDS.RECENT, list.slice(0, RECENT_PLAY_LIMIT))
  }).finally(() => {
    loadingList = undefined
  })
  return loadingList
}

const saveRecentPlays = (list: LX.Music.MusicInfo[]) => {
  rendererSend(WIN_MAIN_RENDERER_EVENT_NAME.save_data, { path: DATA_KEYS.recentPlays, data: list })
  listMusicOverwrite(LIST_IDS.RECENT, list)
  window.app_event.myListUpdate([LIST_IDS.RECENT])
}

export const recordRecentPlay = async(track: LX.Music.MusicInfo) => {
  const list = await getRecentPlays()
  if (list[0]?.id === track.id) return
  const nextList = [track, ...list.filter(item => item.id !== track.id)]
  saveRecentPlays(nextList.slice(0, RECENT_PLAY_LIMIT))
}

export const removeRecentPlays = async(ids: string[]) => {
  const list = await getRecentPlays()
  const nextList = list.filter(track => !ids.includes(track.id))
  if (nextList.length !== list.length) saveRecentPlays(nextList)
}

export const updateRecentPlays = async(tracks: LX.Music.MusicInfo[]) => {
  if (!tracks.length) return
  const list = await getRecentPlays()
  const updates = new Map(tracks.map(track => [track.id, track]))
  if (list.some(track => updates.has(track.id))) {
    saveRecentPlays(list.map(track => updates.get(track.id) ?? track))
  }
}
