import { updateListMusicsPosition } from '@renderer/store/list/action'
import { computed, nextTick, ref, shallowRef, watch } from '@common/utils/vueTools'

export default ({ props, list, selectedList, removeAllSelect }) => {
  const isShowMusicSortModal = ref(false)
  const selectedNum = ref(0)
  const musicInfo = ref(null)
  const pendingList = shallowRef(null)
  const canDragTracks = computed(() => list.value.length > 1 && pendingList.value !== list.value)
  watch(list, () => { pendingList.value = null })

  const reorderMusic = async({ key, position }) => {
    if (!canDragTracks.value) return
    const tracks = list.value
    pendingList.value = tracks
    try {
      await updateListMusicsPosition({ listId: props.listId, position, ids: [key] })
    } catch (error) {
      if (pendingList.value === tracks) pendingList.value = null
      throw error
    }
  }

  const handleShowSortModal = (index, single) => {
    if (selectedList.value.length && !single) {
      selectedNum.value = selectedList.value.length
    } else {
      selectedNum.value = 0
      musicInfo.value = list.value[index]
    }
    nextTick(() => {
      isShowMusicSortModal.value = true
    })
  }

  const sortMusic = num => {
    num = Math.min(num, list.value.length)
    updateListMusicsPosition({
      listId: props.listId,
      position: num - 1,
      ids: (selectedNum.value ? [...selectedList.value] : [musicInfo.value]).map(m => m.id),
    })
    removeAllSelect()
    isShowMusicSortModal.value = false
  }

  return {
    canDragTracks,
    reorderMusic,
    isShowMusicSortModal,
    selectedNum,
    selectedSortMusicInfo: musicInfo,
    handleShowSortModal,
    sortMusic,
  }
}
