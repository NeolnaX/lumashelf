<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { api, type ShelfItem, type User } from '../api';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const users = ref<User[]>([]);
const items = ref<ShelfItem[]>([]);
const activeTab = ref('users');

const adminCount = computed(() => users.value.filter((user) => user.role === 'admin').length);
const disabledCount = computed(() => users.value.filter((user) => user.disabled).length);
const userItemCount = computed(() =>
  users.value.map((user) => ({
    ...user,
    itemCount: items.value.filter((item) => item.user_id === user.id).length
  }))
);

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

async function changeUserRole(user: User, role: 'user' | 'admin') {
  try {
    await api.updateUser(user.id, { role, disabled: Boolean(user.disabled) });
    ElMessage.success('角色已更新');
    await loadAdminData();
    if (user.id === auth.user?.id) await auth.bootstrap();
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '更新失败');
  }
}

async function toggleDisabled(user: User, disabled: boolean) {
  try {
    await api.updateUser(user.id, { role: user.role, disabled });
    ElMessage.success(disabled ? '用户已禁用' : '用户已启用');
    await loadAdminData();
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '更新失败');
  }
}

onMounted(loadAdminData);
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>管理员后台</h1>
        <p>切换用户角色、启停账号，并查看全站收藏内容。</p>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <i class="stat-dot dot-blue"></i>
        <span>用户数量</span>
        <strong>{{ users.length }}</strong>
      </div>
      <div class="stat-card">
        <i class="stat-dot dot-teal"></i>
        <span>收藏总数</span>
        <strong>{{ items.length }}</strong>
      </div>
      <div class="stat-card">
        <i class="stat-dot dot-green"></i>
        <span>管理员数量</span>
        <strong>{{ adminCount }}</strong>
      </div>
      <div class="stat-card">
        <i class="stat-dot dot-red"></i>
        <span>禁用账号</span>
        <strong>{{ disabledCount }}</strong>
      </div>
    </div>

    <div class="content-card">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="用户角色切换" name="users">
          <el-table :data="userItemCount" empty-text="暂无用户">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="username" label="用户名" min-width="130" />
            <el-table-column prop="itemCount" label="收藏数" width="100" />
            <el-table-column label="当前角色" width="130">
              <template #default="{ row }">
                <el-tag :type="row.role === 'admin' ? 'warning' : 'info'">
                  {{ row.role === 'admin' ? '管理员' : '普通用户' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="角色切换" width="230">
              <template #default="{ row }">
                <el-segmented
                  :model-value="row.role"
                  :options="[
                    { label: '普通用户', value: 'user' },
                    { label: '管理员', value: 'admin' }
                  ]"
                  @update:model-value="changeUserRole(row, $event as 'user' | 'admin')"
                />
              </template>
            </el-table-column>
            <el-table-column label="账号状态" width="130">
              <template #default="{ row }">
                <el-switch
                  :model-value="!row.disabled"
                  active-text="启用"
                  inactive-text="禁用"
                  @update:model-value="toggleDisabled(row, !$event)"
                />
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="注册时间" width="190" />
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="全站收藏管理" name="items">
          <el-table :data="items" empty-text="暂无收藏">
            <el-table-column label="封面" width="86">
              <template #default="{ row }">
                <div class="cover-thumb">
                  <img v-if="row.cover_url" :src="row.cover_url" :alt="row.title" />
                  <span v-else>{{ row.type.slice(0, 1) }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="title" label="标题" min-width="180" />
            <el-table-column prop="username" label="所属用户" width="130" />
            <el-table-column prop="type" label="类型" width="100" />
            <el-table-column prop="status" label="状态" width="110" />
            <el-table-column prop="priority" label="优先级" width="100" />
            <el-table-column prop="finish_date" label="完成日期" width="130" />
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button size="small" type="danger" @click="removeItem(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>
  </section>
</template>
