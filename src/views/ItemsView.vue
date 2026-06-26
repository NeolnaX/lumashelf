<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search } from '@element-plus/icons-vue';
import { api, type ItemPayload, type ShelfItem } from '../api';

const loading = ref(false);
const dialogVisible = ref(false);
const editingId = ref<number | null>(null);
const typeFilter = ref('');
const statusFilter = ref('');
const items = ref<ShelfItem[]>([]);

const form = reactive<ItemPayload>({
  title: '',
  type: '图书',
  status: '想看',
  rating: 0,
  cover_url: '',
  priority: '普通',
  source_url: '',
  finish_date: '',
  note: ''
});

const dialogTitle = computed(() => (editingId.value ? '编辑收藏' : '新增收藏'));

async function loadItems() {
  loading.value = true;
  const params = new URLSearchParams();
  if (typeFilter.value) params.set('type', typeFilter.value);
  if (statusFilter.value) params.set('status', statusFilter.value);
  try {
    const data = await api.listItems(params.toString() ? `?${params.toString()}` : '');
    items.value = data.items;
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  editingId.value = null;
  Object.assign(form, {
    title: '',
    type: '图书',
    status: '想看',
    rating: 0,
    cover_url: '',
    priority: '普通',
    source_url: '',
    finish_date: '',
    note: ''
  });
}

function openCreate() {
  resetForm();
  dialogVisible.value = true;
}

function openEdit(item: ShelfItem) {
  editingId.value = item.id;
  Object.assign(form, {
    title: item.title,
    type: item.type,
    status: item.status,
    rating: item.rating,
    cover_url: item.cover_url || '',
    priority: item.priority || '普通',
    source_url: item.source_url || '',
    finish_date: item.finish_date || '',
    note: item.note || ''
  });
  dialogVisible.value = true;
}

async function saveItem() {
  if (!form.title.trim()) {
    ElMessage.warning('请输入标题');
    return;
  }
  if (editingId.value) {
    await api.updateItem(editingId.value, form);
    ElMessage.success('修改成功');
  } else {
    await api.createItem(form);
    ElMessage.success('新增成功');
  }
  dialogVisible.value = false;
  await loadItems();
}

async function deleteItem(item: ShelfItem) {
  await ElMessageBox.confirm(`确认删除「${item.title}」吗？`, '删除确认', { type: 'warning' });
  await api.deleteItem(item.id);
  ElMessage.success('删除成功');
  await loadItems();
}

onMounted(loadItems);
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>收藏管理</h1>
        <p>管理图书、课程、电影和文章等个人资料。</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增收藏</el-button>
    </div>

    <div class="content-card">
      <div class="toolbar">
        <el-select v-model="typeFilter" clearable placeholder="类型筛选">
          <el-option label="图书" value="图书" />
          <el-option label="课程" value="课程" />
          <el-option label="电影" value="电影" />
          <el-option label="文章" value="文章" />
        </el-select>
        <el-select v-model="statusFilter" clearable placeholder="状态筛选">
          <el-option label="想看" value="想看" />
          <el-option label="进行中" value="进行中" />
          <el-option label="已完成" value="已完成" />
        </el-select>
        <el-button :icon="Search" @click="loadItems">查询</el-button>
      </div>

      <el-table v-loading="loading" :data="items" empty-text="暂无收藏">
        <el-table-column label="封面" width="86">
          <template #default="{ row }">
            <div class="cover-thumb">
              <img v-if="row.cover_url" :src="row.cover_url" :alt="row.title" />
              <span v-else>{{ row.type.slice(0, 1) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="180" />
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column prop="priority" label="优先级" width="100">
          <template #default="{ row }">
            <el-tag :type="row.priority === '高' ? 'danger' : row.priority === '低' ? 'info' : 'success'">
              {{ row.priority }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="rating" label="评分" width="150">
          <template #default="{ row }">
            <el-rate :model-value="row.rating" disabled />
          </template>
        </el-table-column>
        <el-table-column prop="finish_date" label="完成日期" width="130" />
        <el-table-column prop="note" label="备注" min-width="180" show-overflow-tooltip />
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="openEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="deleteItem(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="620px">
      <el-form label-position="top">
        <div class="editor-layout">
          <div class="cover-preview">
            <img v-if="form.cover_url" :src="form.cover_url" alt="封面预览" />
            <div v-else>
              <span>{{ form.type.slice(0, 1) }}</span>
              <small>封面预览</small>
            </div>
          </div>
          <div>
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="例如：深入浅出 Vue.js" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="form.type">
            <el-option label="图书" value="图书" />
            <el-option label="课程" value="课程" />
            <el-option label="电影" value="电影" />
            <el-option label="文章" value="文章" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio-button label="想看" />
            <el-radio-button label="进行中" />
            <el-radio-button label="已完成" />
          </el-radio-group>
        </el-form-item>
        <el-form-item label="优先级">
          <el-segmented v-model="form.priority" :options="['低', '普通', '高']" />
        </el-form-item>
        <el-form-item label="评分">
          <el-rate v-model="form.rating" />
        </el-form-item>
        <el-form-item label="封面图片 URL">
          <el-input v-model="form.cover_url" placeholder="https://example.com/cover.jpg" />
        </el-form-item>
        <el-form-item label="来源链接">
          <el-input v-model="form.source_url" placeholder="https://example.com" />
        </el-form-item>
        <el-form-item label="完成日期">
          <el-date-picker
            v-model="form.finish_date"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择完成日期"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.note" type="textarea" :rows="3" />
        </el-form-item>
          </div>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveItem">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
