<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api, type ShelfItem } from '../api';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const items = ref<ShelfItem[]>([]);

const stats = computed(() => ({
  total: items.value.length,
  reading: items.value.filter((item) => item.status === '进行中').length,
  done: items.value.filter((item) => item.status === '已完成').length,
  books: items.value.filter((item) => item.type === '图书').length
}));

onMounted(async () => {
  const data = await api.listItems();
  items.value = data.items;
});
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>首页概览</h1>
        <p>{{ auth.user?.username }}，这里是你的资料收藏统计。</p>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <span>收藏总数</span>
        <strong>{{ stats.total }}</strong>
      </div>
      <div class="stat-card">
        <span>进行中</span>
        <strong>{{ stats.reading }}</strong>
      </div>
      <div class="stat-card">
        <span>已完成</span>
        <strong>{{ stats.done }}</strong>
      </div>
      <div class="stat-card">
        <span>图书数量</span>
        <strong>{{ stats.books }}</strong>
      </div>
    </div>

    <div class="content-card">
      <el-table :data="items.slice(0, 6)" empty-text="暂无收藏，请先新增条目">
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="type" label="类型" width="110" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column prop="rating" label="评分" width="120">
          <template #default="{ row }">
            <el-rate :model-value="row.rating" disabled />
          </template>
        </el-table-column>
      </el-table>
    </div>
  </section>
</template>
