<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api, type Todo } from './api'

type Filter = 'all' | 'active' | 'done'

const todos = ref<Todo[]>([])
const newTitle = ref('')
const filter = ref<Filter>('all')
const loading = ref(true)
const error = ref('')

const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'active', label: 'ยังไม่เสร็จ' },
  { key: 'done', label: 'เสร็จแล้ว' }
]

const now = new Date()
const today = now.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const greeting = now.getHours() < 12 ? 'อรุณสวัสดิ์ ☀️' : now.getHours() < 18 ? 'สวัสดีตอนบ่าย 🌤️' : 'สวัสดีตอนเย็น 🌙'

const filtered = computed(() =>
  todos.value.filter((t) => filter.value === 'all' || (filter.value === 'done' ? t.completed : !t.completed))
)
const doneCount = computed(() => todos.value.filter((t) => t.completed).length)
const activeCount = computed(() => todos.value.length - doneCount.value)
const percent = computed(() => (todos.value.length ? Math.round((doneCount.value / todos.value.length) * 100) : 0))

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

async function run(fn: () => Promise<void>) {
  error.value = ''
  try {
    await fn()
  } catch (e) {
    error.value = (e as Error).message
  }
}

const load = () =>
  run(async () => {
    todos.value = await api.list()
  }).finally(() => (loading.value = false))

const add = () =>
  run(async () => {
    const title = newTitle.value.trim()
    if (!title) return
    todos.value.unshift(await api.create(title))
    newTitle.value = ''
  })

const toggle = (t: Todo) =>
  run(async () => {
    Object.assign(t, await api.update(t.id, { completed: !t.completed }))
  })

const remove = (t: Todo) =>
  run(async () => {
    await api.remove(t.id)
    todos.value = todos.value.filter((x) => x.id !== t.id)
  })

const clearDone = () =>
  run(async () => {
    const done = todos.value.filter((t) => t.completed)
    await Promise.all(done.map((t) => api.remove(t.id)))
    todos.value = todos.value.filter((t) => !t.completed)
  })

onMounted(load)
</script>

<template>
  <div class="app">
    <!-- ฝั่งซ้าย: สรุปภาพรวม -->
    <aside class="side">
      <div>
        <p class="hello">{{ greeting }}</p>
        <h1>Todo List</h1>
        <p class="date">{{ today }}</p>
      </div>

      <div class="ring" :style="{ '--p': percent }">
        <div class="ring-inner">
          <strong>{{ percent }}%</strong>
          <span>สำเร็จ</span>
        </div>
      </div>

      <div class="stats">
        <div><strong>{{ todos.length }}</strong><span>ทั้งหมด</span></div>
        <div><strong>{{ activeCount }}</strong><span>ค้างอยู่</span></div>
        <div><strong>{{ doneCount }}</strong><span>เสร็จแล้ว</span></div>
      </div>
    </aside>

    <!-- ฝั่งขวา: รายการ -->
    <main class="panel">
      <form class="add" @submit.prevent="add">
        <input v-model="newTitle" maxlength="255" placeholder="วันนี้มีอะไรต้องทำบ้าง..." aria-label="เพิ่มรายการ" />
        <button type="submit" :disabled="!newTitle.trim()">
          <span class="plus">+</span><span class="txt">เพิ่ม</span>
        </button>
      </form>

      <p v-if="error" class="error" role="alert">⚠️ {{ error }}</p>

      <div class="toolbar">
        <nav class="filters">
          <button v-for="f in filters" :key="f.key" :class="{ on: filter === f.key }" @click="filter = f.key">
            {{ f.label }}
          </button>
        </nav>
        <button v-if="doneCount" class="clear" @click="clearDone">ล้างที่เสร็จแล้ว</button>
      </div>

      <p v-if="loading" class="empty">กำลังโหลด...</p>
      <div v-else-if="!filtered.length" class="empty">
        <div class="emoji">🌿</div>
        <strong>ยังไม่มีรายการ</strong>
        <p>พิมพ์สิ่งที่ต้องทำในช่องด้านบนแล้วกดเพิ่มได้เลย</p>
      </div>

      <TransitionGroup v-else name="list" tag="ul">
        <li v-for="t in filtered" :key="t.id" :class="{ done: t.completed }">
          <label>
            <input type="checkbox" :checked="t.completed" @change="toggle(t)" />
            <span class="box">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7" /></svg>
            </span>
            <span class="text">
              <span class="title">{{ t.title }}</span>
              <small>เพิ่มเมื่อ {{ fmt(t.created_at) }}</small>
            </span>
          </label>
          <button class="del" aria-label="ลบรายการ" @click="remove(t)">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></svg>
          </button>
        </li>
      </TransitionGroup>
    </main>
  </div>
</template>