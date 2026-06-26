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
  high: items.value.filter((item) => item.priority === '高').length
}));

const typeRows = computed(() =>
  ['图书', '课程', '电影', '文章'].map((type) => ({
    type,
    count: items.value.filter((item) => item.type === type).length
  }))
);

const focusItems = computed(() => items.value.filter((item) => item.priority === '高').slice(0, 5));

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
        <i class="stat-dot dot-blue"></i>
        <span>收藏总数</span>
        <strong>{{ stats.total }}</strong>
      </div>
      <div class="stat-card">
        <i class="stat-dot dot-teal"></i>
        <span>进行中</span>
        <strong>{{ stats.reading }}</strong>
      </div>
      <div class="stat-card">
        <i class="stat-dot dot-green"></i>
        <span>已完成</span>
        <strong>{{ stats.done }}</strong>
      </div>
      <div class="stat-card">
        <i class="stat-dot dot-red"></i>
        <span>高优先级</span>
        <strong>{{ stats.high }}</strong>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="content-card">
        <h2>类型分布</h2>
        <div class="type-list">
          <div v-for="row in typeRows" :key="row.type" class="type-row">
            <span>{{ row.type }}</span>
            <el-progress :percentage="stats.total ? Math.round((row.count / stats.total) * 100) : 0" />
            <strong>{{ row.count }}</strong>
          </div>
        </div>
      </div>

      <div class="content-card">
        <h2>重点收藏</h2>
        <div v-if="focusItems.length" class="shelf-strip">
          <div v-for="item in focusItems" :key="item.id" class="shelf-item">
            <div class="cover-thumb cover-large">
              <img v-if="item.cover_url" :src="item.cover_url" :alt="item.title" />
              <span v-else>{{ item.type.slice(0, 1) }}</span>
            </div>
            <div>
              <strong>{{ item.title }}</strong>
              <small>{{ item.type }} / {{ item.status }}</small>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无高优先级收藏" />
      </div>
    </div>

    <div class="content-card">
      <h2>最近收藏</h2>
      <el-table :data="items.slice(0, 6)" empty-text="暂无收藏，请先新增条目">
        <el-table-column label="封面" width="86">
          <template #default="{ row }">
            <div class="cover-thumb">
              <img v-if="row.cover_url" :src="row.cover_url" :alt="row.title" />
              <span v-else>{{ row.type.slice(0, 1) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="type" label="类型" width="110" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column prop="priority" label="优先级" width="100" />
        <el-table-column prop="rating" label="评分" width="120">
          <template #default="{ row }">
            <el-rate :model-value="row.rating" disabled />
          </template>
        </el-table-column>
      </el-table>
    </div>
  </section>
</template>
