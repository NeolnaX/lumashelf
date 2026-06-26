<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { api, type ShelfItem, type User } from '../api';

const users = ref<User[]>([]);
const items = ref<ShelfItem[]>([]);

async function loadAdminData() {
  const [userData, itemData] = await Promise.all([api.adminUsers(), api.adminItems()]);
  users.value = userData.users;
  items.value = itemData.items;
}

async function removeItem(item: ShelfItem) {
  await ElMessageBox.confirm(`管理员确认删除「${item.title}」吗？`, '删除确认', { type: 'warning' });
  await api.deleteItem(item.id);
  ElMessage.success('删除成功');
  await loadAdminData();
}

onMounted(loadAdminData);
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>管理员后台</h1>
        <p>查看系统用户和全部收藏条目。</p>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <span>用户数量</span>
        <strong>{{ users.length }}</strong>
      </div>
      <div class="stat-card">
        <span>收藏总数</span>
        <strong>{{ items.length }}</strong>
      </div>
    </div>

    <div class="content-card" style="margin-bottom: 20px">
      <el-table :data="users" empty-text="暂无用户">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="role" label="角色" width="120" />
        <el-table-column prop="created_at" label="注册时间" width="190" />
      </el-table>
    </div>

    <div class="content-card">
      <el-table :data="items" empty-text="暂无收藏">
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="username" label="所属用户" width="130" />
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button size="small" type="danger" @click="removeItem(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </section>
</template>
