<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Collection, DataBoard, Management, SwitchButton, UserFilled } from '@element-plus/icons-vue';
import { useAuthStore } from './stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const isPublic = computed(() => route.meta.public);
const roleLabel = computed(() => (auth.user?.role === 'admin' ? '管理员' : '普通用户'));

function logout() {
  auth.logout();
  router.push('/login');
}
</script>

<template>
  <div class="app-shell" :class="{ 'auth-shell': isPublic }">
    <aside v-if="!isPublic" class="sidebar">
      <div class="brand">
        <span class="brand-mark">L</span>
        <div>
          <strong>LumaShelf</strong>
          <small>Personal Library</small>
        </div>
      </div>
      <div class="identity-panel">
        <el-icon><UserFilled /></el-icon>
        <div>
          <strong>{{ auth.user?.username }}</strong>
          <span>{{ roleLabel }}</span>
        </div>
      </div>
      <el-segmented
        v-if="auth.user?.role === 'admin'"
        class="mode-switch"
        :model-value="route.path === '/admin' ? 'admin' : 'user'"
        :options="[
          { label: '用户模式', value: 'user' },
          { label: '管理模式', value: 'admin' }
        ]"
        @update:model-value="router.push($event === 'admin' ? '/admin' : '/dashboard')"
      />
      <el-menu :default-active="route.path" router>
        <el-menu-item index="/dashboard">
          <el-icon><DataBoard /></el-icon>
          <span>首页概览</span>
        </el-menu-item>
        <el-menu-item index="/items">
          <el-icon><Collection /></el-icon>
          <span>收藏管理</span>
        </el-menu-item>
        <el-menu-item v-if="auth.user?.role === 'admin'" index="/admin">
          <el-icon><Management /></el-icon>
          <span>管理员后台</span>
        </el-menu-item>
      </el-menu>
      <button class="logout" type="button" @click="logout">
        <el-icon><SwitchButton /></el-icon>
        退出登录
      </button>
    </aside>
    <main class="main-panel">
      <router-view />
    </main>
  </div>
</template>
