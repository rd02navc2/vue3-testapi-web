<template>
  <div class="pos-upgrade-page">
    <div class="pos-upgrade-container">
      <!-- 頁首 -->
      <header class="page-header">
        <div>
          <h1 class="page-title">POS 版更申請與審核儀表板</h1>
          <p class="page-sub">
            管理 POS 系統版本更新申請、附件上傳、IT 接收確認、上版結案與退回重送流程
          </p>
        </div>
        <div class="header-actions">
          <button
            type="button"
            :class="['btn', useMock ? 'btn-mock-on' : 'btn-outline']"
            @click="useMock = !useMock; loadList(1)"
          >
            Mock 假資料：{{ useMock ? '開啟中' : '已關閉' }}
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading || rows.length === 0"
            @click="exportCsv"
          >
            匯出 CSV
          </button>
          <button
            type="button"
            @click="openCreateModal"
            :disabled="loading"
            class="btn btn-primary"
          >
            + 新增版更申請
          </button>
          <button
            type="button"
            @click="loadList(pagination.page)"
            :disabled="loading"
            class="btn btn-dark"
          >
            {{ loading ? '載入中...' : '重新整理' }}
          </button>
        </div>
      </header>

      <!-- 訊息提示列 -->
      <div
        v-if="alert.message"
        :class="['alert', alert.type === 'success' ? 'alert-ok' : 'alert-err']"
        role="alert"
      >
        <span>{{ alert.message }}</span>
        <button type="button" @click="alert.message = ''" class="alert-close">
          關閉
        </button>
      </div>

      <!-- KPI 摘要卡片列 -->
      <section class="kpi-grid" aria-label="版更狀態摘要">
        <div class="kpi-card">
          <span class="kpi-label">本頁／總筆數</span>
          <strong class="kpi-value mono">{{ rows.length }} / {{ pagination.records }}</strong>
          <span class="kpi-sub">第 {{ pagination.page }} 頁</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">待處理（提出／待上版）</span>
          <strong class="kpi-value mono">{{ pendingCount }}</strong>
          <span class="kpi-sub">狀態 1 與狀態 2</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">已更版結案</span>
          <strong class="kpi-value mono">{{ completedCount }}</strong>
          <span class="kpi-sub">狀態 3（已更版）</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">重大更新 (Y)</span>
          <strong class="kpi-value mono">{{ majorCount }}</strong>
          <span class="kpi-sub">依本頁資料統計</span>
        </div>
      </section>

      <!-- 查詢條件卡片 -->
      <section class="card filter-card">
        <form @submit.prevent="loadList(1)" class="filter-grid">
          <div class="field">
            <label for="search-key">關鍵字 (search_key)</label>
            <input
              id="search-key"
              v-model.trim="queryForm.search_key"
              type="text"
              placeholder="搜尋版本編號或申請說明"
              class="input-control"
            />
          </div>

          <div class="field">
            <label for="search-status">申請狀態 (search_status)</label>
            <select
              id="search-status"
              v-model="queryForm.search_status"
              class="input-control"
            >
              <option value="">全部狀態</option>
              <option value="1">1 - 提出申請</option>
              <option value="2">2 - 確認完成 / 準備上版</option>
              <option value="3">3 - 已更版</option>
              <option value="4">4 - 已退回</option>
            </select>
          </div>

          <div class="field">
            <label for="sort-dir">版本排序 (sord)</label>
            <select
              id="sort-dir"
              v-model="queryForm.sord"
              class="input-control"
            >
              <option value="DESC">由新到舊 (DESC)</option>
              <option value="ASC">由舊到新 (ASC)</option>
            </select>
          </div>

          <div class="filter-actions">
            <button type="submit" :disabled="loading" class="btn btn-primary">
              {{ loading ? '查詢中...' : '查詢清單' }}
            </button>
            <button
              type="button"
              @click="resetFilters"
              :disabled="loading"
              class="btn btn-outline"
            >
              清空條件
            </button>
          </div>
        </form>
      </section>

      <!-- 列表卡片 -->
      <section class="card list-card">
        <div class="section-top">
          <div class="title-group">
            <h2 class="section-title">版更申請清單</h2>
            <span class="record-count">共 {{ pagination.records }} 筆</span>
          </div>

          <div class="page-size-box">
            <label for="page-size">每頁筆數：</label>
            <select
              id="page-size"
              v-model.number="pagination.rows"
              @change="loadList(1)"
              class="select-control select-sm"
            >
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="50">50</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="idx-col">#</th>
                <th>公司代號</th>
                <th>版本編號</th>
                <th>狀態</th>
                <th class="center-col">重大更新</th>
                <th class="center-col">附件</th>
                <th>申請時間</th>
                <th>申請人</th>
                <th>版更說明</th>
                <th>完成上版時間</th>
                <th class="center-col">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="11" class="empty-cell">版更申請資料載入中...</td>
              </tr>
              <tr v-else-if="rows.length === 0">
                <td colspan="11" class="empty-cell">查無版更申請資料</td>
              </tr>
              <tr
                v-else
                v-for="(item, idx) in rows"
                :key="item.id || `${item.c_no}-${item.version_no}`"
                class="data-row"
              >
                <td class="idx-col text-muted">
                  {{ (pagination.page - 1) * pagination.rows + idx + 1 }}
                </td>
                <td class="mono">{{ item.c_no || '-' }}</td>
                <td class="mono code-cell">{{ item.version_no || '-' }}</td>
                <td>
                  <span :class="['status-tag', statusBadgeClass(item.status)]">
                    {{ item.status_name || item.status || '-' }}
                  </span>
                </td>
                <td class="center-col">
                  <span v-if="item.is_pos === 'Y'" class="major-tag">重大更新</span>
                  <span v-else class="text-muted">一般</span>
                </td>
                <td class="center-col">
                  <span v-if="item.is_attachment === 'Y'" class="attach-tag">有</span>
                  <span v-else class="text-muted">-</span>
                </td>
                <td class="mono">{{ item.request_date || '-' }}</td>
                <td>{{ item.apply_name || item.apply_id || '-' }}</td>
                <td class="detail-cell" :title="item.request_detail">
                  {{ item.request_detail || '-' }}
                </td>
                <td class="mono">{{ item.complete_it_date || '-' }}</td>
                <td class="center-col">
                  <button
                    type="button"
                    @click="openDetailModal(item)"
                    class="btn-detail"
                  >
                    檢視 / 處理
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 分頁列 -->
        <div class="pagination-bar">
          <div class="page-meta">
            第 <strong>{{ pagination.page }}</strong> /
            <strong>{{ Math.max(pagination.total, 1) }}</strong> 頁
          </div>
          <div class="pagination-actions">
            <button
              type="button"
              @click="loadList(pagination.page - 1)"
              :disabled="loading || pagination.page <= 1"
              class="btn btn-outline btn-sm"
            >
              上一頁
            </button>
            <button
              type="button"
              @click="loadList(pagination.page + 1)"
              :disabled="loading || pagination.page >= pagination.total"
              class="btn btn-outline btn-sm"
            >
              下一頁
            </button>
          </div>
        </div>
      </section>

      <!-- 新增版更申請 Modal -->
      <div
        v-if="createModal.open"
        class="modal-backdrop"
        @click.self="closeCreateModal"
      >
        <div class="modal-dialog modal-md" role="dialog" aria-modal="true" aria-label="新增版更申請">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">新增 POS 版更申請</h3>
              <p class="modal-sub">填寫版本編號與更版說明，可同步上傳最多兩個附件檔案</p>
            </div>
            <button type="button" @click="closeCreateModal" class="modal-close">✕</button>
          </div>

          <form @submit.prevent="submitNewUpgrade" class="modal-body form-stack">
            <div class="form-row-2">
              <div class="field">
                <label for="new-version-no">版本編號 (version_no) *</label>
                <input
                  id="new-version-no"
                  v-model.trim="createForm.version_no"
                  type="text"
                  required
                  placeholder="例如：2026.12.11.02"
                  class="input-control"
                />
              </div>

              <div class="field">
                <label for="new-is-pos">是否為重大更新 (is_pos)</label>
                <select id="new-is-pos" v-model="createForm.is_pos" class="input-control">
                  <option value="N">N - 一般更新</option>
                  <option value="Y">Y - 重大更新</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label for="new-detail">版更說明 (request_detail) *</label>
              <textarea
                id="new-detail"
                v-model.trim="createForm.request_detail"
                rows="4"
                required
                placeholder="請詳細描述本次版本更新內容、影響範圍與注意事項"
                class="input-control textarea-control"
              ></textarea>
            </div>

            <div class="form-row-2">
              <div class="field">
                <label for="new-file-0">附件一 (a00_file)</label>
                <input
                  id="new-file-0"
                  type="file"
                  @change="handleCreateFileUpload($event, 'a00_file')"
                  :disabled="createModal.uploading"
                  class="file-input"
                />
                <span v-if="createForm.a00_file" class="file-uploaded">
                  已上傳：{{ createForm.a00_file }}
                </span>
              </div>

              <div class="field">
                <label for="new-file-1">附件二 (a01_file)</label>
                <input
                  id="new-file-1"
                  type="file"
                  @change="handleCreateFileUpload($event, 'a01_file')"
                  :disabled="createModal.uploading"
                  class="file-input"
                />
                <span v-if="createForm.a01_file" class="file-uploaded">
                  已上傳：{{ createForm.a01_file }}
                </span>
              </div>
            </div>

            <div v-if="createModal.error" class="alert alert-err">
              {{ createModal.error }}
            </div>

            <div class="modal-footer-inline">
              <button
                type="button"
                @click="closeCreateModal"
                :disabled="createModal.submitting || createModal.uploading"
                class="btn btn-outline"
              >
                取消
              </button>
              <button
                type="submit"
                :disabled="createModal.submitting || createModal.uploading"
                class="btn btn-primary"
              >
                {{
                  createModal.uploading
                    ? '檔案上傳中...'
                    : createModal.submitting
                    ? '送出中...'
                    : '送出申請'
                }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- 單筆版更明細與審核 Modal -->
      <div
        v-if="detailModal.open"
        class="modal-backdrop"
        @click.self="closeDetailModal"
      >
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="版更申請明細">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">
                版更申請明細 — {{ detailModal.data.version_no || '-' }}
              </h3>
              <p class="modal-sub">
                公司代號：{{ detailModal.data.c_no || '-' }} ｜
                目前狀態：{{ detailModal.data.status_name || detailModal.data.status || '-' }}
              </p>
            </div>
            <button type="button" @click="closeDetailModal" class="modal-close">✕</button>
          </div>

          <div class="modal-body">
            <div v-if="detailModal.loading" class="empty-cell">明細資料載入中...</div>
            <div v-else-if="detailModal.error" class="alert alert-err">
              {{ detailModal.error }}
            </div>
            <template v-else>
              <!-- 基本與簽核紀錄 -->
              <div class="info-grid">
                <div class="info-box">
                  <h4 class="info-title">申請資訊</h4>
                  <p><strong>申請人：</strong>{{ detailModal.data.apply_name || detailModal.data.apply_id || '-' }}</p>
                  <p><strong>申請人信箱：</strong>{{ detailModal.data.apply_email || '-' }}</p>
                  <p><strong>申請時間：</strong>{{ detailModal.data.request_date || '-' }}</p>
                  <p>
                    <strong>更新級別：</strong>
                    <span v-if="detailModal.data.is_pos === 'Y'" class="major-tag">重大更新 (Y)</span>
                    <span v-else>一般更新 (N)</span>
                  </p>
                </div>

                <div class="info-box">
                  <h4 class="info-title">IT 處理進度</h4>
                  <p>
                    <strong>接收確認：</strong>
                    {{ detailModal.data.it_confirm_id || '-' }}
                    <span v-if="detailModal.data.it_confirm_date">
                      ({{ detailModal.data.it_confirm_date }})
                    </span>
                  </p>
                  <p>
                    <strong>完成上版：</strong>
                    {{ detailModal.data.complete_it_id || '-' }}
                    <span v-if="detailModal.data.complete_it_date">
                      ({{ detailModal.data.complete_it_date }})
                    </span>
                  </p>
                  <p>
                    <strong>退回紀錄：</strong>
                    {{ detailModal.data.reject_it_id || '-' }}
                    <span v-if="detailModal.data.reject_it_date">
                      ({{ detailModal.data.reject_it_date }})
                    </span>
                  </p>
                  <p class="mono">
                    <strong>附件目錄：</strong>{{ detailModal.data.FileDir || '-' }}
                  </p>
                </div>
              </div>

              <!-- 附件清單 -->
              <div class="info-box mt-12">
                <h4 class="info-title">附件檔案</h4>
                <div class="attach-list">
                  <span v-if="detailModal.data.a00_file" class="file-chip">
                    附件一：{{ detailModal.data.a00_file }}
                  </span>
                  <span v-if="detailModal.data.a01_file" class="file-chip">
                    附件二：{{ detailModal.data.a01_file }}
                  </span>
                  <span v-if="detailModal.data.a02_file" class="file-chip">
                    附件三：{{ detailModal.data.a02_file }}
                  </span>
                  <span v-if="detailModal.data.a03_file" class="file-chip">
                    附件四：{{ detailModal.data.a03_file }}
                  </span>
                  <span
                    v-if="
                      !detailModal.data.a00_file &&
                      !detailModal.data.a01_file &&
                      !detailModal.data.a02_file &&
                      !detailModal.data.a03_file
                    "
                    class="text-muted"
                  >
                    無附件檔案
                  </span>
                </div>
              </div>

              <!-- 退回重送編輯區（status === '4'） -->
              <div v-if="detailModal.data.status === '4'" class="info-box mt-12">
                <h4 class="info-title">退回重送修改區（狀態：已退回）</h4>
                <div class="form-stack mt-8">
                  <div class="field">
                    <label for="resubmit-is-pos">是否為重大更新 (is_pos)</label>
                    <select
                      id="resubmit-is-pos"
                      v-model="resubmitForm.is_pos"
                      class="input-control"
                    >
                      <option value="N">N - 一般更新</option>
                      <option value="Y">Y - 重大更新</option>
                    </select>
                  </div>

                  <div class="field">
                    <label for="resubmit-detail">版更說明 (request_detail)</label>
                    <textarea
                      id="resubmit-detail"
                      v-model.trim="resubmitForm.request_detail"
                      rows="3"
                      class="input-control textarea-control"
                    ></textarea>
                  </div>

                  <div class="form-row-2">
                    <div class="field">
                      <label for="resubmit-file-0">重新上傳附件一 (a00_file)</label>
                      <input
                        id="resubmit-file-0"
                        type="file"
                        @change="handleResubmitFileUpload($event, 'a00_file')"
                        :disabled="detailModal.actionLoading"
                        class="file-input"
                      />
                      <span v-if="resubmitForm.a00_file" class="file-uploaded">
                        目前檔名：{{ resubmitForm.a00_file }}
                      </span>
                    </div>

                    <div class="field">
                      <label for="resubmit-file-1">重新上傳附件二 (a01_file)</label>
                      <input
                        id="resubmit-file-1"
                        type="file"
                        @change="handleResubmitFileUpload($event, 'a01_file')"
                        :disabled="detailModal.actionLoading"
                        class="file-input"
                      />
                      <span v-if="resubmitForm.a01_file" class="file-uploaded">
                        目前檔名：{{ resubmitForm.a01_file }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 一般檢視申請說明（非狀態 4） -->
              <div v-else class="info-box mt-12">
                <h4 class="info-title">版更說明</h4>
                <pre class="detail-pre">{{ detailModal.data.request_detail || '-' }}</pre>
              </div>

              <!-- IT 備忘錄區塊 -->
              <div class="info-box mt-12">
                <label for="it-memo-input" class="info-title block-label">
                  IT 備忘錄 / 退回說明 (it_memo)
                </label>
                <textarea
                  id="it-memo-input"
                  v-model="detailModal.itMemoInput"
                  rows="3"
                  placeholder="輸入 IT 測試紀錄、上版備註或退回原因..."
                  class="input-control textarea-control"
                ></textarea>
              </div>
            </template>
          </div>

          <div class="modal-footer">
            <template v-if="!detailModal.loading && !detailModal.error">
              <button
                type="button"
                @click="handleSaveITMemo"
                :disabled="detailModal.actionLoading"
                class="btn btn-outline"
              >
                儲存 IT 備忘錄
              </button>

              <!-- 狀態 1：提出申請 -> IT 接收確認 -->
              <button
                v-if="detailModal.data.status === '1'"
                type="button"
                @click="handleApprove('1')"
                :disabled="detailModal.actionLoading"
                class="btn btn-primary"
              >
                IT 接收確認 (轉準備上版)
              </button>

              <!-- 狀態 2：確認完成 -> 完成上版 或 退回 -->
              <template v-if="detailModal.data.status === '2'">
                <button
                  type="button"
                  @click="handleReturn"
                  :disabled="detailModal.actionLoading"
                  class="btn btn-danger"
                >
                  退回申請
                </button>
                <button
                  type="button"
                  @click="handleApprove('2')"
                  :disabled="detailModal.actionLoading"
                  class="btn btn-success"
                >
                  完成上版結案
                </button>
              </template>

              <!-- 狀態 4：已退回 -> 重新送出申請 -->
              <button
                v-if="detailModal.data.status === '4'"
                type="button"
                @click="handleResubmit"
                :disabled="detailModal.actionLoading"
                class="btn btn-primary"
              >
                儲存並退回重送
              </button>
            </template>

            <button
              type="button"
              @click="closeDetailModal"
              :disabled="detailModal.actionLoading"
              class="btn btn-outline"
            >
              關閉
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { posUpgradeApi } from '@/api/posUpgradeApi';

const loading = ref(false);
const useMock = ref(true); // 預設開啟 Mock 假資料方便測試，接通後端可改為 false 或點頁首按鈕切換
const rows = ref([]);

const alert = reactive({
  type: 'success',
  message: '',
});

const queryForm = reactive({
  search_key: '',
  search_status: '',
  sord: 'DESC',
});

const pagination = reactive({
  page: 1,
  rows: 10,
  total: 1,
  records: 0,
});

const createModal = reactive({
  open: false,
  uploading: false,
  submitting: false,
  error: '',
});

const createForm = reactive({
  version_no: '',
  is_pos: 'N',
  request_detail: '',
  a00_file: '',
  a01_file: '',
});

const detailModal = reactive({
  open: false,
  loading: false,
  actionLoading: false,
  error: '',
  itMemoInput: '',
  data: {},
});

const resubmitForm = reactive({
  is_pos: 'N',
  request_detail: '',
  a00_file: '',
  a01_file: '',
});

const pendingCount = computed(
  () => rows.value.filter((item) => item.status === '1' || item.status === '2').length
);

const completedCount = computed(
  () => rows.value.filter((item) => item.status === '3').length
);

const majorCount = computed(
  () => rows.value.filter((item) => item.is_pos === 'Y').length
);

function escapeCsvCell(val) {
  const text = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportCsv() {
  if (rows.value.length === 0) return;
  const headers = [
    'c_no',
    'version_no',
    'status_name',
    'is_pos',
    'is_attachment',
    'request_date',
    'apply_name',
    'request_detail',
    'complete_it_date',
  ];
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.value.map((r) => headers.map((col) => escapeCsvCell(r?.[col])).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pos_upgrade_list.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function showAlert(type, message) {
  alert.type = type;
  alert.message = message;
}

function statusBadgeClass(status) {
  switch (String(status)) {
    case '1':
      return 'status-apply';
    case '2':
      return 'status-ready';
    case '3':
      return 'status-done';
    case '4':
      return 'status-reject';
    default:
      return '';
  }
}

async function loadList(targetPage = 1) {
  if (targetPage < 1) return;
  loading.value = true;
  alert.message = '';
  try {
    const res = await posUpgradeApi.getPOSUpgrade(
      {
        page: targetPage,
        rows: pagination.rows,
        search_key: queryForm.search_key,
        search_status: queryForm.search_status,
        sord: queryForm.sord,
      },
      { useMock: useMock.value }
    );
    rows.value = res.rows;
    pagination.page = res.page;
    pagination.total = res.total;
    pagination.records = res.records;
  } catch (err) {
    rows.value = [];
    pagination.records = 0;
    showAlert('error', err?.message || '查詢版更申請列表失敗');
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  queryForm.search_key = '';
  queryForm.search_status = '';
  queryForm.sord = 'DESC';
  loadList(1);
}

/* ================= 新增版更申請 ================= */
function openCreateModal() {
  createForm.version_no = '';
  createForm.is_pos = 'N';
  createForm.request_detail = '';
  createForm.a00_file = '';
  createForm.a01_file = '';
  createModal.error = '';
  createModal.open = true;
}

function closeCreateModal() {
  if (createModal.uploading || createModal.submitting) return;
  createModal.open = false;
}

async function handleCreateFileUpload(event, fieldName) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  if (!createForm.version_no.trim()) {
    createModal.error = '上傳附件前請先填寫版本編號 (version_no)';
    event.target.value = '';
    return;
  }

  createModal.uploading = true;
  createModal.error = '';
  try {
    const res = await posUpgradeApi.uploadImage(
      {
        version_no: createForm.version_no,
        file,
      },
      { useMock: useMock.value }
    );
    createForm[fieldName] = res.FileName;
  } catch (err) {
    createModal.error = err?.message || '上傳附件失敗';
    event.target.value = '';
  } finally {
    createModal.uploading = false;
  }
}

async function submitNewUpgrade() {
  if (!createForm.version_no.trim()) {
    createModal.error = '請輸入版本編號';
    return;
  }
  if (!createForm.request_detail.trim()) {
    createModal.error = '請輸入版更說明';
    return;
  }

  createModal.submitting = true;
  createModal.error = '';
  try {
    await posUpgradeApi.savePOSUpgrade(
      {
        status: '1',
        version_no: createForm.version_no,
        request_detail: createForm.request_detail,
        is_pos: createForm.is_pos,
        a00_file: createForm.a00_file,
        a01_file: createForm.a01_file,
      },
      { useMock: useMock.value }
    );
    createModal.open = false;
    showAlert('success', `版本 ${createForm.version_no} 版更申請已送出`);
    await loadList(1);
  } catch (err) {
    createModal.error = err?.message || '送出版更申請失敗';
  } finally {
    createModal.submitting = false;
  }
}

/* ================= 單筆明細與審核操作 ================= */
async function openDetailModal(item) {
  detailModal.open = true;
  detailModal.loading = true;
  detailModal.error = '';
  detailModal.data = {};
  detailModal.itMemoInput = '';

  try {
    const detail = await posUpgradeApi.getPOSUpgradeByNo(
      {
        c_no: item.c_no,
        version_no: item.version_no,
      },
      { useMock: useMock.value }
    );
    detailModal.data = detail;
    detailModal.itMemoInput = detail.it_memo || '';

    resubmitForm.is_pos = detail.is_pos || 'N';
    resubmitForm.request_detail = detail.request_detail || '';
    resubmitForm.a00_file = detail.a00_file || '';
    resubmitForm.a01_file = detail.a01_file || '';
  } catch (err) {
    detailModal.error = err?.message || '讀取版更明細失敗';
  } finally {
    detailModal.loading = false;
  }
}

function closeDetailModal() {
  if (detailModal.actionLoading) return;
  detailModal.open = false;
}

async function handleSaveITMemo() {
  detailModal.actionLoading = true;
  try {
    await posUpgradeApi.saveITMemo(
      {
        c_no: detailModal.data.c_no,
        version_no: detailModal.data.version_no,
        it_memo: detailModal.itMemoInput,
      },
      { useMock: useMock.value }
    );
    detailModal.data.it_memo = detailModal.itMemoInput;
    showAlert('success', 'IT 備忘錄已儲存');
  } catch (err) {
    detailModal.error = err?.message || '儲存 IT 備忘錄失敗';
  } finally {
    detailModal.actionLoading = false;
  }
}

async function handleApprove(currentStatus) {
  detailModal.actionLoading = true;
  detailModal.error = '';
  try {
    await posUpgradeApi.doApprove(
      {
        status: currentStatus,
        c_no: detailModal.data.c_no,
        version_no: detailModal.data.version_no,
        is_pos: detailModal.data.is_pos,
        it_memo: detailModal.itMemoInput,
        apply_email: detailModal.data.apply_email,
        request_detail: detailModal.data.request_detail,
      },
      { useMock: useMock.value }
    );
    detailModal.open = false;
    const actionLabel = currentStatus === '1' ? 'IT 接收確認完成' : '版更完成結案';
    showAlert('success', `${detailModal.data.version_no}：${actionLabel}`);
    await loadList(pagination.page);
  } catch (err) {
    detailModal.error = err?.message || '執行審核失敗';
  } finally {
    detailModal.actionLoading = false;
  }
}

async function handleReturn() {
  if (!detailModal.itMemoInput.trim()) {
    detailModal.error = '退回申請時請先在「IT 備忘錄 / 退回說明」填寫退回原因';
    return;
  }

  detailModal.actionLoading = true;
  detailModal.error = '';
  try {
    await posUpgradeApi.doReturn(
      {
        status: detailModal.data.status,
        c_no: detailModal.data.c_no,
        version_no: detailModal.data.version_no,
        apply_id: detailModal.data.apply_id,
        apply_email: detailModal.data.apply_email,
        it_memo: detailModal.itMemoInput,
      },
      { useMock: useMock.value }
    );
    detailModal.open = false;
    showAlert('success', `版本 ${detailModal.data.version_no} 已退回申請人`);
    await loadList(pagination.page);
  } catch (err) {
    detailModal.error = err?.message || '退回申請失敗';
  } finally {
    detailModal.actionLoading = false;
  }
}

async function handleResubmitFileUpload(event, fieldName) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  detailModal.actionLoading = true;
  detailModal.error = '';
  try {
    const res = await posUpgradeApi.uploadImage(
      {
        version_no: detailModal.data.version_no,
        file,
      },
      { useMock: useMock.value }
    );
    resubmitForm[fieldName] = res.FileName;
  } catch (err) {
    detailModal.error = err?.message || '重新上傳附件失敗';
    event.target.value = '';
  } finally {
    detailModal.actionLoading = false;
  }
}

async function handleResubmit() {
  if (!resubmitForm.request_detail.trim()) {
    detailModal.error = '請輸入版更說明';
    return;
  }

  detailModal.actionLoading = true;
  detailModal.error = '';
  try {
    await posUpgradeApi.savePOSUpgrade(
      {
        status: '4',
        version_no: detailModal.data.version_no,
        request_detail: resubmitForm.request_detail,
        is_pos: resubmitForm.is_pos,
        a00_file: resubmitForm.a00_file,
        a01_file: resubmitForm.a01_file,
      },
      { useMock: useMock.value }
    );
    detailModal.open = false;
    showAlert('success', `版本 ${detailModal.data.version_no} 已重新送出申請`);
    await loadList(pagination.page);
  } catch (err) {
    detailModal.error = err?.message || '退回重送失敗';
  } finally {
    detailModal.actionLoading = false;
  }
}

onMounted(() => {
  loadList(1);
});
</script>

<style scoped>
.pos-upgrade-page {
  min-height: 100vh;
  padding: 20px;
  background: #f4f6f9;
  color: #1f2937;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft JhengHei", sans-serif;
  box-sizing: border-box;
}

.pos-upgrade-page *,
.pos-upgrade-page *::before,
.pos-upgrade-page *::after {
  box-sizing: border-box;
}

.pos-upgrade-container {
  max-width: 1440px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  background: #ffffff;
  padding: 18px 22px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.page-sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: #6b7280;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.card {
  background: #ffffff;
  padding: 18px 20px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
}

.alert-ok {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}

.alert-err {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.alert-close {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}

/* KPI 摘要卡片 */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}

.kpi-card {
  background: #ffffff;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  border-left: 4px solid #2563eb;
  padding: 15px 18px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kpi-card:nth-child(2) {
  border-left-color: #d97706;
}

.kpi-card:nth-child(3) {
  border-left-color: #059669;
}

.kpi-card:nth-child(4) {
  border-left-color: #dc2626;
}

.kpi-label {
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
}

.kpi-value {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}

.kpi-sub {
  font-size: 12px;
  color: #9ca3af;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.input-control,
.select-control {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  padding: 8px 11px;
  font-size: 14px;
  color: #111827;
  background: #ffffff;
}

.textarea-control {
  resize: vertical;
  font-family: inherit;
  line-height: 1.5;
}

.select-sm {
  width: auto;
  min-width: 78px;
  padding: 6px 10px;
  font-size: 13px;
}

.input-control:focus,
.select-control:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.list-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #111827;
}

.record-count {
  font-size: 13px;
  color: #6b7280;
}

.page-size-box {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #4b5563;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table th,
.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
  vertical-align: middle;
}

.data-table thead th {
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
  text-align: left;
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.data-row:hover {
  background: #f8fafc;
}

.idx-col {
  width: 52px;
  text-align: center !important;
}

.text-muted {
  color: #6b7280;
}

.center-col {
  text-align: center !important;
}

.code-cell {
  font-weight: 700;
  color: #0f172a;
}

.detail-cell {
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #374151;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.status-tag {
  display: inline-block;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: #f1f5f9;
  color: #334155;
  border: 1px solid #cbd5e1;
}

.status-apply {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}

.status-ready {
  background: #fffbeb;
  color: #b45309;
  border-color: #fde68a;
}

.status-done {
  background: #ecfdf5;
  color: #047857;
  border-color: #a7f3d0;
}

.status-reject {
  background: #fef2f2;
  color: #b91c1c;
  border-color: #fecaca;
}

.major-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  background: #fef2f2;
  color: #dc2626;
  border: 1px solid #fecaca;
}

.attach-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  background: #f0fdf4;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.empty-cell {
  text-align: center !important;
  padding: 32px 16px !important;
  color: #9ca3af;
}

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.page-meta {
  font-size: 13px;
  color: #4b5563;
}

.pagination-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 7px;
  padding: 8px 15px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
  white-space: nowrap;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.btn-primary {
  background: #2563eb;
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.btn-secondary {
  background: #4b5563;
  color: #ffffff;
}

.btn-secondary:hover:not(:disabled) {
  background: #374151;
}

.btn-mock-on {
  background: #ede9fe;
  color: #5b21b6;
  border: 1px solid #c4b5fd;
}

.btn-success {
  background: #059669;
  color: #ffffff;
}

.btn-success:hover:not(:disabled) {
  background: #047857;
}

.btn-danger {
  background: #dc2626;
  color: #ffffff;
}

.btn-danger:hover:not(:disabled) {
  background: #b91c1c;
}

.btn-dark {
  background: #1e293b;
  color: #ffffff;
}

.btn-dark:hover:not(:disabled) {
  background: #0f172a;
}

.btn-outline {
  background: #ffffff;
  color: #374151;
  border: 1px solid #cbd5e1;
}

.btn-outline:hover:not(:disabled) {
  background: #f8fafc;
}

.btn-detail {
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-detail:hover {
  background: #dbeafe;
}

/* Modal 樣式 */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 1000;
}

.modal-dialog {
  width: 100%;
  max-width: 920px;
  max-height: 90vh;
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.15);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-md {
  max-width: 680px;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #111827;
}

.modal-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #6b7280;
}

.modal-close {
  border: none;
  background: transparent;
  font-size: 18px;
  color: #6b7280;
  cursor: pointer;
  padding: 2px 6px;
}

.modal-close:hover {
  color: #111827;
}

.modal-body {
  padding: 18px 20px;
  overflow-y: auto;
}

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form-row-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.file-input {
  font-size: 13px;
  color: #374151;
}

.file-uploaded {
  font-size: 12px;
  color: #059669;
  font-weight: 600;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}

.info-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px 14px;
  font-size: 13px;
}

.info-box p {
  margin: 5px 0 0;
  color: #334155;
  word-break: break-all;
}

.info-title {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.block-label {
  display: block;
}

.mt-8 {
  margin-top: 8px;
}

.mt-12 {
  margin-top: 12px;
}

.attach-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.file-chip {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 6px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  font-size: 12px;
  color: #1e293b;
}

.detail-pre {
  margin: 4px 0 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.6;
  color: #1f2937;
}

.modal-footer,
.modal-footer-inline {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

.modal-footer {
  padding: 12px 20px;
  border-top: 1px solid #e5e7eb;
  background: #f8fafc;
}

.modal-footer-inline {
  padding-top: 6px;
}

@media (max-width: 640px) {
  .pos-upgrade-page {
    padding: 12px;
  }

  .page-header,
  .card {
    padding: 15px;
  }
}
</style>
