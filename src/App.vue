<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Collection, DataBoard, Management, SwitchButton } from '@element-plus/icons-vue';
import { useAuthStore } from './stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const isPublic = computed(() => route.meta.public);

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
          <small>数字书架</small>
        </div>
      </div>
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
