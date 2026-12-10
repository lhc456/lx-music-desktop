<template>
  <div :class="$style.container">
    <div :class="$style.actions">
      <base-btn type="button" min :disabled="!canPlayAll" @click="handlePlayAll">{{ $t('list__play_all') }}</base-btn>
    </div>
    <material-online-list
      ref="listRef"
      :class="$style.list"
      :page="listDetailInfo.page"
      :limit="listDetailInfo.limit"
      :total="listDetailInfo.total"
      :list="listDetailInfo.list"
      :no-item="listDetailInfo.noItemLabel"
      @show-menu="hideListsMenu"
      @play-list="handlePlayList"
      @toggle-page="togglePage"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from '@common/utils/vueTools'
import { playSongListDetail } from '../action'
import useList from './useList'


const props = defineProps<{
  source: LX.OnlineSource
  boardId?: string
}>()

const emit = defineEmits(['show-menu'])

const {
  listRef,
  listDetailInfo,
  getList,
  handlePlayList,
} = useList()

const canPlayAll = computed(() => (
  props.boardId === listDetailInfo.id && !listDetailInfo.noItemLabel && listDetailInfo.list.length > 0
))

const handlePlayAll = async() => {
  if (!canPlayAll.value) return
  await playSongListDetail(listDetailInfo.id)
}

watch(() => props.boardId, (boardId) => {
  if (!boardId) return
  getList(boardId, 1)
}, {
  immediate: true,
})


const hideListsMenu = () => {
  emit('show-menu')
}

const togglePage = (page: number) => {
  getList(listDetailInfo.id, page)
}

const hideMenu = () => {
  listRef.value.handleMenuClick()
}

defineExpose({ hideMenu })


</script>


<style lang="less" module>
.container {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.actions {
  flex: none;
  display: flex;
  align-items: center;
  min-height: 38px;
  padding: 0 12px;
  border-bottom: var(--color-list-header-border-bottom);
}

.list {
  flex: 1;
  min-height: 0;
}

</style>
