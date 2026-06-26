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
  if (form.username.length < 3 || form.password.length < 6) {
    ElMessage.warning('用户名至少3位，密码至少6位');
    return;
  }
  loading.value = true;
  try {
    await auth.register(form.username, form.password);
    router.push('/dashboard');
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '注册失败');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <section class="auth-page">
    <div class="auth-copy">
      <span>LumaShelf</span>
      <h1>创建一个轻量、现代的资料管理工作台</h1>
      <p>第一个注册用户会自动成为管理员，后续用户默认为普通用户。</p>
    </div>
    <div class="auth-card">
      <h1>创建账号</h1>
      <p>注册后即可管理自己的资料收藏</p>
      <el-form label-position="top" @submit.prevent="submit">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="至少3位字符" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password placeholder="至少6位字符" />
        </el-form-item>
        <div class="form-actions">
          <el-button link type="primary" @click="router.push('/login')">已有账号</el-button>
          <el-button type="primary" :loading="loading" @click="submit">注册</el-button>
        </div>
      </el-form>
    </div>
  </section>
</template>
