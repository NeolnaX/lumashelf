<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();
const loading = ref(false);
const form = reactive({ username: '', password: '' });

async function submit() {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码');
    return;
  }
  loading.value = true;
  try {
    await auth.login(form.username, form.password);
    router.push('/dashboard');
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '登录失败');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <section class="auth-page">
    <div class="auth-copy">
      <span>LumaShelf</span>
      <h1>把学习资料整理成清晰的个人数字书架</h1>
      <p>统一管理图书、课程、文章和影音资料，支持角色权限、状态跟踪和管理员后台。</p>
    </div>
    <div class="auth-card">
      <h1>欢迎回来</h1>
      <p>登录后继续管理你的收藏资料</p>
      <el-form label-position="top" @submit.prevent="submit">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <div class="form-actions">
          <el-button link type="primary" @click="router.push('/register')">创建账号</el-button>
          <el-button type="primary" :loading="loading" @click="submit">登录</el-button>
        </div>
      </el-form>
    </div>
  </section>
</template>
