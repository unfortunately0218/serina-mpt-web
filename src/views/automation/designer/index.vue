<template>
  <div class="automation-designer">
    <div class="designer-head">
      <div class="designer-head__left">
        <ElInput
          v-model="form.name"
          class="name-input"
          placeholder="脚本名称"
          maxlength="60"
          :disabled="!canManage"
        />
        <ElTag :type="scriptType === 'JS' ? 'warning' : 'primary'" effect="plain" size="small">
          {{ scriptType === 'JS' ? 'JS 脚本' : '拖拽流程' }}
        </ElTag>
        <ElTag v-if="detail?.visibility === 'PUBLIC'" type="success" effect="light" size="small">
          公共 · {{ libraryName || '脚本库' }}
        </ElTag>
        <ElTag v-if="!canManage" type="info" effect="plain" size="small" title="无管理脚本权限，仅可查看">
          只读
        </ElTag>
      </div>
      <div class="designer-head__right">
        <ElButton :icon="Setting" :disabled="!canManage" @click="openInputs">运行参数</ElButton>
        <ElButton :icon="VideoPlay" :loading="running" :disabled="!canRun" @click="tryRun">试运行</ElButton>
        <ElButton type="primary" :icon="Check" :loading="saving" :disabled="!canManage" @click="save()">
          保存
        </ElButton>
      </div>
    </div>

    <!-- 拖拽流程 -->
    <div v-if="scriptType === 'FLOW'" class="designer-body">
      <aside class="palette">
        <div class="palette__title">节点</div>
        <div
          v-for="item in palette"
          :key="item.type"
          class="palette__item"
          :class="{ 'palette__item--readonly': !canManage }"
          :draggable="canManage"
          @dragstart="onDragStart(item.type, $event)"
          @dragend="resetDrag"
          @click="addNode(item.type)"
        >
          <span class="palette__dot" :style="{ background: item.color }" />
          <div>
            <div class="palette__name">{{ item.label }}</div>
            <div class="palette__desc">{{ item.desc }}</div>
          </div>
        </div>
        <div class="palette__hint">拖动或点击添加到画布</div>
      </aside>

      <main class="canvas" @dragover.prevent="onCanvasDragOver" @drop="onCanvasDrop">
        <div v-if="!nodes.length" class="canvas__empty">
          <div class="canvas__empty-title">从左侧添加第一个节点</div>
          <div class="canvas__empty-desc">典型流程：获取数据 → JS 处理 → 条件判断 → 生成报表 / 发通知</div>
        </div>
        <div class="canvas__flow">
          <template v-for="(node, index) in nodes" :key="node.id">
            <div
              class="node"
              :class="{
                'node--active': node.id === selectedId,
                'node--dragging': dragKind === 'node' && dragNodeId === node.id,
                'node--insert-top': dropIndex === index,
                'node--insert-bottom': dropIndex === index + 1 && index === nodes.length - 1
              }"
              :draggable="canManage"
              @dragstart="onNodeDragStart(index, $event)"
              @dragend="resetDrag"
              @dragover.stop.prevent="onNodeDragOver(index, $event)"
              @drop.stop.prevent="onNodeDrop(index, $event)"
              @click="selectNode(node.id)"
            >
              <div class="node__head">
                <span class="node__index">{{ index + 1 }}</span>
                <span class="node__type" :style="{ color: typeMeta(node.type).color }">
                  {{ typeMeta(node.type).label }}
                </span>
                <span class="node__name">{{ node.name }}</span>
                <span class="node__actions" @click.stop>
                  <ElButton link size="small" :disabled="index === 0" @click="move(index, -1)">上移</ElButton>
                  <ElButton link size="small" :disabled="index === nodes.length - 1" @click="move(index, 1)">下移</ElButton>
                  <ElButton link size="small" type="danger" @click="removeNode(index)">删除</ElButton>
                </span>
              </div>
              <div class="node__summary">{{ summary(node) }}</div>
            </div>
            <div
              v-if="index < nodes.length - 1"
              class="canvas__arrow"
              :class="{ 'canvas__arrow--active': dropIndex === index + 1 }"
              @dragover.stop.prevent="onArrowDragOver(index)"
              @drop.stop.prevent="onArrowDrop(index)"
            >
              ↓
            </div>
          </template>
        </div>
      </main>

      <div
        v-if="dragKind === 'node'"
        class="designer-trash"
        :class="{ 'designer-trash--active': trashActive }"
        @dragover.stop.prevent="trashActive = true"
        @dragleave.stop="trashActive = false"
        @drop.stop.prevent="dropToTrash"
      >
        <ElIcon><Delete /></ElIcon>
        <span>拖到这里删除节点</span>
      </div>

      <aside class="config">
        <template v-if="selected">
          <div class="config__title">节点配置</div>
          <ElForm label-position="top" size="small" @submit.prevent>
            <ElFormItem label="节点名称">
              <ElInput v-model="selected.name" placeholder="用于日志展示" />
            </ElFormItem>

            <!-- 获取数据 -->
            <template v-if="selected.type === 'fetch'">
              <ElFormItem label="数据集" required>
                <ElSelect v-model="selected.config.dataset" placeholder="选择要获取的数据" style="width: 100%" @change="onDatasetChange">
                  <ElOption v-for="ds in datasets" :key="ds.key" :label="ds.name" :value="ds.key" />
                </ElSelect>
                <div v-if="currentDataset" class="config__hint">{{ currentDataset.description }}</div>
              </ElFormItem>
              <ElFormItem label="筛选条件">
                <div class="filters">
                  <div v-if="hasFilterItems(selected.config)" class="filters__logic">
                    <span class="filters__logic-label">条件与条件组</span>
                    <ElRadioGroup v-model="selected.config.filterLogic" size="small">
                      <ElRadioButton value="AND">与</ElRadioButton>
                      <ElRadioButton value="OR">或</ElRadioButton>
                    </ElRadioGroup>
                    <span class="filters__logic-hint">
                      {{ selected.config.filterLogic === 'OR' ? '满足任一即可' : '需全部满足' }}
                    </span>
                  </div>

                  <FilterCondition
                    v-for="(f, fi) in selected.config.filters"
                    :key="`f${fi}`"
                    :condition="f"
                    :filters="currentDataset?.filters || []"
                    @remove="selected!.config.filters.splice(fi, 1)"
                  />

                  <div v-for="(g, gi) in selected.config.filterGroups" :key="`g${gi}`" class="filter-group">
                    <div class="filter-group__head">
                      <span class="filter-group__title">条件组 {{ gi + 1 }}</span>
                      <ElRadioGroup v-model="g.logic" size="small">
                        <ElRadioButton value="AND">组内与</ElRadioButton>
                        <ElRadioButton value="OR">组内或</ElRadioButton>
                      </ElRadioGroup>
                      <ElButton
                        link
                        type="danger"
                        size="small"
                        class="filter-group__remove"
                        @click="removeFilterGroup(selected!, gi)"
                      >
                        移除组
                      </ElButton>
                    </div>
                    <FilterCondition
                      v-for="(f, fi) in g.conditions"
                      :key="`c${fi}`"
                      :condition="f"
                      :filters="currentDataset?.filters || []"
                      @remove="g.conditions.splice(fi, 1)"
                    />
                    <ElButton
                      size="small"
                      text
                      type="primary"
                      :disabled="!selected.config.dataset"
                      @click="addGroupCondition(g)"
                    >
                      + 组内筛选条件
                    </ElButton>
                  </div>

                  <div class="filters__actions">
                    <ElButton
                      size="small"
                      text
                      type="primary"
                      :disabled="!selected.config.dataset"
                      @click="addFilter(selected!)"
                    >
                      + 添加筛选条件
                    </ElButton>
                    <ElButton
                      size="small"
                      text
                      type="primary"
                      :disabled="!selected.config.dataset"
                      @click="addFilterGroup(selected!)"
                    >
                      + 添加条件组
                    </ElButton>
                  </div>
                  <div class="config__hint">
                    固定值与运行时输入均可一次填写多个值（逗号或换行分隔），「等于/不等于」自动按「属于/不属于」匹配；
                    条件之间与条件组之间按上方「与/或」组合，组内可单独选择「与/或」。
                  </div>
                </div>
              </ElFormItem>
              <ElFormItem label="返回字段">
                <ElSelect
                  v-model="selected.config.fields"
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  clearable
                  placeholder="全部字段（可只选需要的列）"
                  style="width: 100%"
                >
                  <ElOption
                    v-for="f in currentDataset?.fields || []"
                    :key="f.key"
                    :label="`${f.label}（${f.key}）`"
                    :value="f.key"
                  />
                </ElSelect>
                <div class="config__hint">只取所需列可减少数据量，留空返回全部</div>
              </ElFormItem>
              <ElFormItem label="排序">
                <div class="sort-row">
                  <ElSelect v-model="selected.config.sortField" clearable placeholder="默认排序" size="small" style="width: 190px">
                    <ElOption
                      v-for="f in currentDataset?.fields || []"
                      :key="f.key"
                      :label="f.label"
                      :value="f.key"
                    />
                  </ElSelect>
                  <ElSelect v-model="selected.config.sortDir" size="small" style="width: 90px" :disabled="!selected.config.sortField">
                    <ElOption label="降序" value="desc" />
                    <ElOption label="升序" value="asc" />
                  </ElSelect>
                </div>
              </ElFormItem>
              <ElFormItem label="最多返回行数">
                <ElInputNumber v-model="selected.config.limit" :min="1" :max="5000" :step="100" style="width: 140px" />
              </ElFormItem>
              <ElFormItem label="结果存入变量">
                <ElInput v-model="selected.config.outputVar" placeholder="rows" />
              </ElFormItem>
            </template>

            <!-- 外部 API -->
            <template v-else-if="selected.type === 'api'">
              <ElFormItem label="请求方式">
                <ElSelect v-model="selected.config.method" style="width: 140px">
                  <ElOption v-for="m in ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']" :key="m" :label="m" :value="m" />
                </ElSelect>
              </ElFormItem>
              <ElFormItem label="请求地址" required>
                <ElInput v-model="selected.config.url" placeholder="https://api.example.com/items，支持 {{变量名}}" />
              </ElFormItem>
              <ElFormItem label="请求头">
                <div class="api-headers">
                  <div v-for="(h, hi) in selected.config.headers" :key="hi" class="api-headers__row">
                    <ElInput v-model="h.key" placeholder="Header 名称，如 Authorization" size="small" style="width: 150px" />
                    <ElInput v-model="h.value" placeholder="值，支持 {{变量名}}" size="small" style="flex: 1" />
                    <ElButton link type="danger" size="small" @click="selected!.config.headers.splice(hi, 1)">移除</ElButton>
                  </div>
                  <ElButton size="small" text type="primary" @click="selected!.config.headers.push({ key: '', value: '' })">
                    + 添加请求头
                  </ElButton>
                </div>
              </ElFormItem>
              <ElFormItem v-if="selected.config.method !== 'GET'" label="请求体">
                <ElInput
                  v-model="selected.config.body"
                  type="textarea"
                  :autosize="{ minRows: 2, maxRows: 8 }"
                  class="code-area"
                  placeholder='JSON 或表单文本，支持 {{变量名}}，例如 {"osn":"{{osn}}"}'
                />
              </ElFormItem>
              <ElFormItem label="结果存入变量">
                <ElInput v-model="selected.config.outputVar" placeholder="apiData" />
              </ElFormItem>
              <ElAlert
                type="warning"
                :closable="false"
                show-icon
                title="该节点会把数据发送给第三方接口，保存流程时会再次提醒。请勿在请求头/请求体中写入长期有效的密钥。"
              />
            </template>

            <!-- JS -->
            <template v-else-if="selected.type === 'js'">
              <ElFormItem label="脚本代码">
                <CodeEditor
                  v-model="selected.config.code"
                  height="280px"
                  :readonly="!canManage"
                  placeholder="可用 params（运行时输入）、vars（前序变量）、rows（上一个节点数据）&#10;用 return 返回结果，log(...) 记录日志"
                />
              </ElFormItem>
              <ElFormItem label="结果存入变量">
                <ElInput v-model="selected.config.outputVar" placeholder="jsResult" />
              </ElFormItem>
            </template>

            <!-- 条件判断 -->
            <template v-else-if="selected.type === 'condition'">
              <ElFormItem label="判断表达式">
                <CodeEditor
                  v-model="selected.config.expr"
                  height="140px"
                  :readonly="!canManage"
                  placeholder="JS 表达式，返回真/假。例如：return (vars.rows || []).length > 0"
                />
              </ElFormItem>
              <ElFormItem label="不满足时">
                <ElSelect v-model="selected.config.falseNext" clearable placeholder="结束流程" style="width: 100%">
                  <ElOption
                    v-for="n in jumpTargets(selected.id)"
                    :key="n.id"
                    :label="`跳到：${n.name}`"
                    :value="n.id"
                  />
                </ElSelect>
              </ElFormItem>
              <ElAlert type="info" :closable="false" show-icon title="表达式中可用 params / vars，例如判断前序数据行数、字段值。" />
            </template>

            <!-- 通知 -->
            <template v-else-if="selected.type === 'notify'">
              <ElFormItem label="接收人">
                <ElSelect
                  v-model="notifyTo"
                  multiple
                  filterable
                  remote
                  reserve-keyword
                  :remote-method="searchNotifyUsers"
                  :loading="notifyLoading"
                  placeholder="搜索用户名或昵称，选择一个或多个接收人"
                  no-data-text="没有匹配的账号"
                  style="width: 100%"
                  @visible-change="onNotifyVisible"
                >
                  <ElOption
                    v-for="u in notifyUsers"
                    :key="u.username"
                    :label="u.nickname ? `${u.username}（${u.nickname}）` : u.username"
                    :value="u.username"
                  />
                </ElSelect>
                <div class="config__hint">接收人会在站内通知栏收到消息；只能选择已启用的账号。</div>
              </ElFormItem>
              <ElFormItem label="标题">
                <ElInput v-model="selected.config.title" placeholder="支持 {{变量名}} 模板" />
              </ElFormItem>
              <ElFormItem label="内容">
                <ElInput v-model="selected.config.content" type="textarea" :rows="3" placeholder="支持 {{变量名}} 模板" />
              </ElFormItem>
            </template>

            <!-- 导出报表 -->
            <template v-else-if="selected.type === 'export'">
              <ElFormItem label="数据变量">
                <ElInput v-model="selected.config.source" placeholder="rows（上一个节点结果可留空）" />
              </ElFormItem>
              <ElFormItem label="文件名">
                <ElInput v-model="selected.config.fileName" placeholder="库存预警报表" />
              </ElFormItem>
              <ElFormItem label="文件格式">
                <ElRadioGroup v-model="selected.config.format" size="small">
                  <ElRadioButton value="xlsx">Excel (.xlsx)</ElRadioButton>
                  <ElRadioButton value="xls">Excel 97-2003 (.xls)</ElRadioButton>
                  <ElRadioButton value="csv">CSV (.csv)</ElRadioButton>
                </ElRadioGroup>
              </ElFormItem>
              <ElFormItem label="导出列">
                <div class="columns">
                  <div v-for="(col, ci) in selected.config.columns" :key="ci" class="columns__item">
                    <div class="columns__row">
                      <ElSelect
                        v-model="col.key"
                        filterable
                        allow-create
                        default-first-option
                        placeholder="字段"
                        size="small"
                        style="width: 170px"
                        @change="onExportKeyChange(col)"
                      >
                        <ElOption
                          v-for="f in exportFieldOptions"
                          :key="f.key"
                          :label="`${f.label}（${f.key}）`"
                          :value="f.key"
                        />
                      </ElSelect>
                      <ElInput v-model="col.label" placeholder="列标题（必填，显示在表格首行）" size="small" style="flex: 1" />
                      <ElButton link type="danger" size="small" @click="selected!.config.columns.splice(ci, 1)">移除</ElButton>
                    </div>
                    <ColumnComputeEditor v-model="col.expr" :fields="exportFieldOptions" :base-key="col.key" />
                  </div>
                  <ElButton
                    size="small"
                    text
                    type="primary"
                    @click="selected!.config.columns.push({ key: '', label: '', expr: '' })"
                  >
                    + 添加列
                  </ElButton>
                  <div class="config__hint">
                    不配置列时按数据首行字段全部导出。每一列选择“直接取值 / 加减乘除 / 条件判断 / 取整 / 随机数”即可，
                    任意方式都能在“继续运算”里继续加减乘除、取整或加随机数；无需写代码，“高级公式”仅建议了解公式的用户使用。
                  </div>
                </div>
              </ElFormItem>
            </template>

            <!-- 等待 -->
            <template v-else-if="selected.type === 'delay'">
              <ElFormItem label="等待秒数">
                <ElInputNumber v-model="selected.config.seconds" :min="0" :max="10" />
              </ElFormItem>
            </template>
          </ElForm>
        </template>
        <div v-else class="config__empty">点击画布中的节点进行配置</div>
      </aside>
    </div>

    <!-- JS 脚本 -->
    <div v-else class="js-body">
      <div class="js-body__editor">
        <CodeEditor
          v-model="jsCode"
          height="100%"
          :readonly="!canManage"
          placeholder="// 可用：params（运行时输入）、vars（流程变量）、rows（前序数据）&#10;// 用 return 返回结果，用 log(...) 记录日志&#10;const list = (rows || []).filter(r => Number(r.stock) < 10);&#10;log('低库存 ' + list.length + ' 条');&#10;return list;"
        />
      </div>
      <div class="js-body__side">
        <div class="js-body__title">运行参数</div>
        <div v-if="!inputDefs.length" class="js-body__empty">未定义，点击顶部「运行参数」添加</div>
        <div v-for="def in inputDefs" :key="def.key" class="js-body__param">
          <code>{{ def.key }}</code>
          <span>{{ def.label || def.key }}</span>
        </div>
        <div class="js-body__hint">
          params 为运行时输入对象；vars / rows 仅流程节点中可用；JS 脚本在沙箱内执行，无法读取文件或访问网络。
        </div>
      </div>
    </div>

    <!-- 运行参数定义 -->
    <ElDialog v-model="inputsVisible" title="运行参数定义" width="600px" append-to-body>
      <div class="input-defs">
        <div v-for="(def, i) in inputDefs" :key="i" class="input-defs__row">
          <ElInput v-model="def.key" placeholder="参数名，如 osn" size="small" style="width: 130px" />
          <ElInput v-model="def.label" placeholder="显示名" size="small" style="width: 130px" />
          <ElSelect v-model="def.type" size="small" style="width: 90px">
            <ElOption label="文本" value="text" />
            <ElOption label="数字" value="number" />
            <ElOption label="日期" value="date" />
          </ElSelect>
          <ElInput v-model="def.default" placeholder="默认值" size="small" style="width: 120px" />
          <ElButton link type="danger" size="small" @click="inputDefs.splice(i, 1)">移除</ElButton>
        </div>
        <ElButton size="small" text type="primary" @click="inputDefs.push({ key: '', label: '', type: 'text', default: '' })">
          + 添加参数
        </ElButton>
        <div class="config__hint">
          在「获取数据」筛选条件中选择「运行时输入」并填入参数名，或在 JS 里通过 params.参数名 取值。
        </div>
      </div>
      <template #footer>
        <ElButton @click="inputsVisible = false">取消</ElButton>
        <ElButton type="primary" @click="applyInputs">确定</ElButton>
      </template>
    </ElDialog>

    <RunDialog
      v-model="runVisible"
      :script-id="scriptId"
      :script-name="form.name"
      :inputs-json="savedInputsJson"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import {
    ElAlert,
    ElButton,
    ElDialog,
    ElForm,
    ElFormItem,
    ElIcon,
    ElInput,
    ElInputNumber,
    ElMessage,
    ElMessageBox,
    ElOption,
    ElRadioButton,
    ElRadioGroup,
    ElSelect,
    ElTag
  } from 'element-plus'
  import { Check, Delete, Setting, VideoPlay } from '@element-plus/icons-vue'
  import {
    fetchDatasets,
    fetchScriptDetail,
    fetchShareUsers,
    updateScript,
    type AutomationDatasetFilter,
    type AutomationDatasetInfo,
    type AutomationScriptDetail,
    type AutomationShareUser
  } from '@/api/automation'
  import { usePermission } from '@/hooks/core/usePermission'
  import { useWorktabStore } from '@/store/modules/worktab'
  import CodeEditor from '@/components/business/code-editor.vue'
  import ColumnComputeEditor from '../modules/column-compute-editor.vue'
  import RunDialog from '../modules/run-dialog.vue'
  import FilterCondition from '../modules/filter-condition.vue'

  defineOptions({ name: 'AutomationDesigner' })

  interface FlowNode {
    id: string
    type: string
    name: string
    config: Record<string, any>
  }
  interface InputDef {
    key: string
    label: string
    type: 'text' | 'number' | 'date'
    default: any
  }

  const route = useRoute()
  const router = useRouter()
  const worktabStore = useWorktabStore()
  const scriptId = Number(route.params.id)
  const { hasPermission } = usePermission()
  const canManage = computed(() => hasPermission('automation:script:manage'))
  const canRun = computed(() => hasPermission('automation:script:run'))

  const detail = ref<AutomationScriptDetail | null>(null)
  const datasets = ref<AutomationDatasetInfo[]>([])
  const form = reactive({ name: '', description: '', tags: '', libraryName: '' })
  const libraryName = ref('')
  const scriptType = ref<'FLOW' | 'JS'>('FLOW')
  const nodes = ref<FlowNode[]>([])
  const jsCode = ref('')
  const selectedId = ref('')
  const saving = ref(false)
  const running = ref(false)

  const inputDefs = ref<InputDef[]>([])
  const inputsVisible = ref(false)
  const savedInputsJson = ref<string | null>(null)
  const runVisible = ref(false)

  const palette = [
    { type: 'fetch', label: '获取站内数据', desc: '商品/库存/订单/销售，可自定义筛选', color: '#409eff' },
    { type: 'api', label: '调用外部 API', desc: '请求第三方接口，接入返回数据', color: '#0ea5a4' },
    { type: 'js', label: 'JS 处理', desc: '沙箱内对数据做计算与转换', color: '#e6a23c' },
    { type: 'condition', label: '条件判断', desc: '表达式为真继续，否则结束或跳转', color: '#67c23a' },
    { type: 'export', label: '生成报表', desc: '导出为 Excel / CSV 文件', color: '#8e44ad' },
    { type: 'notify', label: '发送通知', desc: '给指定用户推送站内通知', color: '#f56c6c' },
    { type: 'delay', label: '等待', desc: '间隔若干秒后继续', color: '#909399' }
  ]

  const typeMeta = (type: string) => palette.find((p) => p.type === type) || { label: type, color: '#909399' }

  const selected = computed(() => nodes.value.find((n) => n.id === selectedId.value) || null)
  const currentDataset = computed(() =>
    datasets.value.find((d) => d.key === selected.value?.config?.dataset)
  )

  /** 导出节点向上游找最近的取数节点，用它的数据集字段做列选择 */
  function upstreamDataset(node: FlowNode) {
    const index = nodes.value.findIndex((n) => n.id === node.id)
    for (let i = index - 1; i >= 0; i--) {
      const prev = nodes.value[i]
      if (prev.type === 'fetch' && prev.config.dataset) {
        return datasets.value.find((d) => d.key === prev.config.dataset) || null
      }
    }
    return null
  }

  const exportFieldOptions = computed(() => {
    const node = selected.value
    if (!node || node.type !== 'export') return []
    return upstreamDataset(node)?.fields || []
  })

  function onExportKeyChange(col: any) {
    if (!col.label && col.key) {
      const hit = exportFieldOptions.value.find((f) => f.key === col.key)
      if (hit) col.label = hit.label
    }
  }

  const notifyUsers = ref<AutomationShareUser[]>([])
  const notifyLoading = ref(false)
  let notifySeq = 0

  const notifyTo = computed<string[]>({
    get: () =>
      String(selected.value?.config?.to || '')
        .split(/[,，;；\n]/)
        .map((v) => v.trim())
        .filter(Boolean),
    set: (v) => {
      if (selected.value) selected.value.config.to = (v || []).join(',')
    }
  })

  async function searchNotifyUsers(keyword: string) {
    const seq = ++notifySeq
    notifyLoading.value = true
    try {
      const list = await fetchShareUsers(keyword?.trim() || undefined)
      if (seq === notifySeq) notifyUsers.value = list
    } catch {
      if (seq === notifySeq) notifyUsers.value = []
    } finally {
      if (seq === notifySeq) notifyLoading.value = false
    }
  }

  function onNotifyVisible(open: boolean) {
    if (open && !notifyUsers.value.length) searchNotifyUsers('')
  }

  function newId() {
    return `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  }

  function createNode(type: string): FlowNode {
    const base: FlowNode = { id: newId(), type, name: typeMeta(type).label, config: {} }
    switch (type) {
      case 'fetch':
        base.config = {
          dataset: '',
          filterLogic: 'AND',
          filters: [],
          filterGroups: [],
          fields: [],
          sortField: '',
          sortDir: 'desc',
          limit: 500,
          outputVar: 'rows'
        }
        break
      case 'js':
        base.config = { code: '', outputVar: 'jsResult' }
        break
      case 'api':
        base.config = {
          method: 'GET',
          url: '',
          headers: [],
          body: '',
          outputVar: 'apiData'
        }
        break
      case 'condition':
        base.config = { expr: '', falseNext: '' }
        break
      case 'notify':
        base.config = { to: '', title: '自动化流程通知', content: '脚本执行完成' }
        break
      case 'export':
        base.config = { source: '', fileName: '自动化报表', format: 'xlsx', columns: [] }
        break
      case 'delay':
        base.config = { seconds: 1 }
        break
    }
    return base
  }

  function addNode(type: string) {
    if (!canManage.value) return
    const node = createNode(type)
    nodes.value.push(node)
    selectedId.value = node.id
  }

  type DragKind = '' | 'palette' | 'node'
  const dragKind = ref<DragKind>('')
  const dragType = ref('')
  const dragNodeId = ref('')
  const dragFromIndex = ref(-1)
  const dropIndex = ref(-1)
  const trashActive = ref(false)

  function onDragStart(type: string, e: DragEvent) {
    if (!canManage.value) {
      e.preventDefault()
      return
    }
    dragKind.value = 'palette'
    dragType.value = type
    dragNodeId.value = ''
    dragFromIndex.value = -1
    dropIndex.value = -1
    e.dataTransfer?.setData('text/plain', `palette:${type}`)
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copy'
  }

  function onNodeDragStart(index: number, e: DragEvent) {
    if (!canManage.value) {
      e.preventDefault()
      return
    }
    const node = nodes.value[index]
    if (!node) return
    dragKind.value = 'node'
    dragType.value = node.type
    dragNodeId.value = node.id
    dragFromIndex.value = index
    dropIndex.value = -1
    e.dataTransfer?.setData('text/plain', `node:${node.id}`)
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
  }

  function resetDrag() {
    dragKind.value = ''
    dragType.value = ''
    dragNodeId.value = ''
    dragFromIndex.value = -1
    dropIndex.value = -1
    trashActive.value = false
  }

  function insertAt(target: number) {
    if (dragKind.value === 'palette') {
      const node = createNode(dragType.value)
      nodes.value.splice(target, 0, node)
      selectedId.value = node.id
      return
    }
    if (dragKind.value !== 'node') return
    const from = dragFromIndex.value
    if (from < 0) return
    let to = target > from ? target - 1 : target
    to = Math.max(0, Math.min(to, nodes.value.length - 1))
    if (to === from) return
    const [node] = nodes.value.splice(from, 1)
    nodes.value.splice(to, 0, node)
    selectedId.value = node.id
  }

  function onCanvasDragOver() {
    if (!canManage.value || !dragKind.value) return
    if (dragKind.value === 'node') dropIndex.value = nodes.value.length
  }

  function onCanvasDrop(e: DragEvent) {
    e.preventDefault()
    if (!canManage.value) {
      resetDrag()
      return
    }
    insertAt(nodes.value.length)
    resetDrag()
  }

  function onNodeDragOver(index: number, e: DragEvent) {
    if (!canManage.value || !dragKind.value) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    dropIndex.value = e.clientY < rect.top + rect.height / 2 ? index : index + 1
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = dragKind.value === 'palette' ? 'copy' : 'move'
    }
  }

  function onNodeDrop(index: number, e: DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!canManage.value) {
      resetDrag()
      return
    }
    insertAt(dropIndex.value >= 0 ? dropIndex.value : index)
    resetDrag()
  }

  function onArrowDragOver(index: number) {
    if (!canManage.value || !dragKind.value) return
    dropIndex.value = index + 1
  }

  function onArrowDrop(index: number) {
    if (!canManage.value) {
      resetDrag()
      return
    }
    insertAt(index + 1)
    resetDrag()
  }

  function dropToTrash() {
    if (dragKind.value === 'node') {
      const index = nodes.value.findIndex((n) => n.id === dragNodeId.value)
      if (index >= 0) {
        const [removed] = nodes.value.splice(index, 1)
        if (removed.id === selectedId.value) selectedId.value = ''
      }
    }
    resetDrag()
  }

  function selectNode(id: string) {
    selectedId.value = id
  }

  function move(index: number, delta: number) {
    if (!canManage.value) return
    const target = index + delta
    if (target < 0 || target >= nodes.value.length) return
    const arr = nodes.value
    ;[arr[index], arr[target]] = [arr[target], arr[index]]
  }

  function removeNode(index: number) {
    if (!canManage.value) return
    const [removed] = nodes.value.splice(index, 1)
    if (removed.id === selectedId.value) selectedId.value = ''
  }

  function jumpTargets(selfId: string) {
    return nodes.value.filter((n) => n.id !== selfId)
  }

  function summary(node: FlowNode) {
    switch (node.type) {
      case 'fetch': {
        const ds = datasets.value.find((d) => d.key === node.config.dataset)
        const conds = (node.config.filters || []).length
        const groups = (node.config.filterGroups || []).length
        const groupText = groups ? `、${groups} 个条件组` : ''
        return ds
          ? `${ds.name} · ${conds} 个条件${groupText} · 最多 ${node.config.limit || 500} 行`
          : '未选择数据集'
      }
      case 'js':
        return (node.config.code || '').trim().split('\n')[0]?.slice(0, 60) || '未编写代码'
      case 'api':
        return node.config.url
          ? `${node.config.method || 'GET'} ${node.config.url.slice(0, 50)}${node.config.url.length > 50 ? '…' : ''}`
          : '未填写请求地址'
      case 'condition':
        return node.config.expr ? `当 ${node.config.expr}` : '未填写表达式'
      case 'export': {
        const fmt = node.config.format === 'xls' ? 'xls' : node.config.format === 'csv' ? 'csv' : 'xlsx'
        return `文件：${node.config.fileName || '自动化报表'}.${fmt}`
      }
      case 'notify':
        return `接收人：${node.config.to || '未填写'}`
      case 'delay':
        return `等待 ${node.config.seconds ?? 1} 秒`
    }
    return ''
  }

  function onDatasetChange(key: string) {
    if (!selected.value) return
    selected.value.config.filters = []
    selected.value.config.filterGroups = []
    selected.value.config.filterLogic = 'AND'
    const ds = datasets.value.find((d) => d.key === key)
    if (!ds) return
    const first = ds.filters[0]
    if (first) selected.value.config.filters.push(newCondition(first))
  }

  function newCondition(first: AutomationDatasetFilter): Record<string, any> {
    return {
      field: first.key,
      op: first.ops[0] || 'eq',
      mode: 'fixed',
      value: '',
      inputKey: '',
      code: ''
    }
  }

  const hasFilterItems = (config: any) =>
    (config.filters?.length || 0) + (config.filterGroups?.length || 0) > 0

  function addFilter(target: FlowNode) {
    const first = currentDataset.value?.filters[0]
    if (!first) return
    target.config.filters.push(newCondition(first))
  }

  function addFilterGroup(target: FlowNode) {
    const first = currentDataset.value?.filters[0]
    if (!first) return
    target.config.filterGroups.push({ logic: 'AND', conditions: [newCondition(first)] })
  }

  function removeFilterGroup(target: FlowNode, index: number) {
    target.config.filterGroups.splice(index, 1)
  }

  function addGroupCondition(group: { conditions: any[] }) {
    const first = currentDataset.value?.filters[0]
    if (!first) return
    group.conditions.push(newCondition(first))
  }

  async function load() {
    if (!scriptId || Number.isNaN(scriptId)) {
      ElMessage.error('脚本不存在')
      router.replace('/automation/script')
      return
    }
    const [d, ds] = await Promise.all([fetchScriptDetail(scriptId), fetchDatasets().catch(() => [])])
    detail.value = d
    datasets.value = ds
    form.name = d.name
    form.description = d.description || ''
    form.tags = d.tags || ''
    form.libraryName = (d as any).libraryName || ''
    libraryName.value = form.libraryName
    scriptType.value = d.scriptType === 'JS' ? 'JS' : 'FLOW'
    jsCode.value = d.jsCode || ''
    savedInputsJson.value = d.inputsJson || null
    inputDefs.value = parseInputDefs(d.inputsJson)
    if (scriptType.value === 'FLOW') {
      try {
        const flow = JSON.parse(d.flowJson || '{}')
        const rawList: any[] = Array.isArray(flow.nodes) ? flow.nodes : []
        nodes.value = rawList.map((n) => {
          const node: FlowNode = {
            id: n.id || newId(),
            type: n.type || 'fetch',
            name: n.name || typeMeta(n.type).label,
            config: n.config || {}
          }
          if (node.type === 'fetch') {
            if (!Array.isArray(node.config.filters)) node.config.filters = []
            if (!Array.isArray(node.config.filterGroups)) node.config.filterGroups = []
            node.config.filterGroups.forEach((g: any) => {
              if (!Array.isArray(g.conditions)) g.conditions = []
              if (g.logic !== 'OR') g.logic = 'AND'
            })
            if (node.config.filterLogic !== 'OR') node.config.filterLogic = 'AND'
            if (!Array.isArray(node.config.fields)) node.config.fields = []
          }
          if (node.type === 'export') {
            if (!Array.isArray(node.config.columns)) node.config.columns = []
            if (!['xlsx', 'xls', 'csv'].includes(node.config.format)) node.config.format = 'csv'
          }
          if (node.type === 'api') {
            if (!node.config.method) node.config.method = 'GET'
            if (!Array.isArray(node.config.headers)) node.config.headers = []
          }
          return node
        })
      } catch {
        nodes.value = []
      }
    }
    worktabStore.updateTabTitle(route.path, `${scriptType.value === 'JS' ? '脚本设计器' : '流程设计器'} · ${d.name}`)
  }

  function parseInputDefs(json?: string | null): InputDef[] {
    if (!json) return []
    try {
      const arr = JSON.parse(json)
      return Array.isArray(arr)
        ? arr.filter((x: any) => x && x.key).map((x: any) => ({
            key: x.key,
            label: x.label || '',
            type: x.type || 'text',
            default: x.default ?? ''
          }))
        : []
    } catch {
      return []
    }
  }

  function openInputs() {
    inputsVisible.value = true
  }

  function applyInputs() {
    inputDefs.value = inputDefs.value.filter((d) => d.key.trim())
    inputsVisible.value = false
  }

  function buildBody() {
    const cleanedDefs = inputDefs.value.filter((d) => d.key.trim())
    const inputsJson = cleanedDefs.length ? JSON.stringify(cleanedDefs) : null
    const flowJson =
      scriptType.value === 'FLOW'
        ? JSON.stringify({ start: nodes.value[0]?.id || '', nodes: nodes.value })
        : null
    return {
      name: form.name.trim(),
      description: form.description,
      tags: form.tags,
      libraryId: detail.value?.libraryId ?? null,
      scriptType: scriptType.value,
      flowJson,
      jsCode: scriptType.value === 'JS' ? jsCode.value : null,
      inputsJson
    }
  }

  async function save(silent = false) {
    if (!canManage.value) {
      if (!silent) ElMessage.warning('无管理脚本权限，无法保存')
      return false
    }
    if (!form.name.trim()) {
      ElMessage.warning('请填写脚本名称')
      return false
    }
    if (scriptType.value === 'FLOW' && !nodes.value.length) {
      ElMessage.warning('流程至少需要一个节点')
      return false
    }
    const apiCount = scriptType.value === 'FLOW' ? nodes.value.filter((n) => n.type === 'api').length : 0
    if (apiCount > 0) {
      try {
        await ElMessageBox.confirm(
          `流程包含 ${apiCount} 个「调用外部 API」节点。保存并运行后，相关数据会被发送到第三方接口，请确认请求地址与内容安全可信。`,
          '外部 API 风险提醒',
          { type: 'warning', confirmButtonText: '确认保存', cancelButtonText: '取消' }
        )
      } catch {
        return false
      }
    }
    saving.value = true
    try {
      const body = buildBody()
      await updateScript(scriptId, body)
      savedInputsJson.value = body.inputsJson
      worktabStore.updateTabTitle(route.path, `${scriptType.value === 'JS' ? '脚本设计器' : '流程设计器'} · ${body.name}`)
      if (!silent) ElMessage.success('已保存')
      return true
    } catch {
      return false
    } finally {
      saving.value = false
    }
  }

  async function tryRun() {
    if (!canRun.value) {
      ElMessage.warning('无运行脚本权限')
      return
    }
    running.value = true
    try {
      // 有管理权限时先保存草稿再试运行；无管理权限直接运行已保存版本
      const ok = canManage.value ? await save(true) : true
      if (ok) runVisible.value = true
    } finally {
      running.value = false
    }
  }

  onMounted(load)</script>

<style scoped lang="scss">
  .automation-designer {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  .designer-head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;
    margin-bottom: 12px;

    &__left,
    &__right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .name-input {
      width: clamp(160px, 22vw, 240px);
    }
  }

  .designer-body {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 12px;
  }

  .designer-trash {
    position: absolute;
    left: 50%;
    bottom: 20px;
    z-index: 10;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 20px;
    border: 1px dashed var(--el-color-danger);
    border-radius: 10px;
    background: var(--el-bg-color);
    color: var(--el-color-danger);
    font-size: 13px;
    box-shadow: 0 8px 24px rgb(0 0 0 / 12%);
    pointer-events: auto;

    &--active {
      border-style: solid;
      background: var(--el-color-danger-light-9);
      box-shadow: 0 0 0 3px var(--el-color-danger-light-7);
    }
  }

  .palette {
    width: 200px;
    flex-shrink: 0;
    padding: 12px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;
    overflow: auto;

    &__title {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 10px;
    }

    &__item {
      display: flex;
      gap: 8px;
      padding: 8px;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 8px;
      cursor: grab;
      user-select: none;

      & + & {
        margin-top: 8px;
      }

      &:hover {
        border-color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);
      }
    }

    &__item--readonly {
      cursor: default;
      opacity: 0.55;

      &:hover {
        border-color: var(--el-border-color-lighter);
        background: transparent;
      }
    }

    &__dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-top: 5px;
      flex-shrink: 0;
    }

    &__name {
      font-size: 13px;
      font-weight: 600;
    }

    &__desc {
      margin-top: 2px;
      font-size: 11px;
      color: var(--el-text-color-secondary);
      line-height: 1.4;
    }

    &__hint {
      margin-top: 12px;
      font-size: 11px;
      color: var(--el-text-color-secondary);
    }
  }

  .canvas {
    flex: 1;
    min-width: 0;
    overflow: auto;
    padding: 16px;
    background: var(--el-fill-color-lighter);
    border: 1px dashed var(--el-border-color);
    border-radius: 12px;

    &__empty {
      text-align: center;
      padding: 80px 0;
      color: var(--el-text-color-secondary);

      &-title {
        font-size: 15px;
        font-weight: 600;
        color: var(--el-text-color-regular);
      }

      &-desc {
        margin-top: 6px;
        font-size: 12px;
      }
    }

    &__flow {
      max-width: 620px;
      margin: 0 auto;
    }

    &__arrow {
      text-align: center;
      color: var(--el-text-color-placeholder);
      line-height: 22px;
      font-size: 14px;
      transition: color 0.15s, transform 0.15s;
    }

    &__arrow--active {
      color: var(--el-color-primary);
      font-weight: 700;
      transform: scaleY(1.25);
    }
  }

  .node {
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-left: 3px solid var(--el-color-primary);
    border-radius: 8px;
    padding: 10px 12px;
    cursor: pointer;
    transition: border-color 0.15s, box-shadow 0.15s, opacity 0.15s;

    &[draggable='true'] {
      cursor: grab;
    }

    &:hover {
      border-color: var(--el-color-primary-light-5);
    }

    &--active {
      border-color: var(--el-color-primary);
      box-shadow: 0 0 0 2px var(--el-color-primary-light-7);
    }

    &--dragging {
      opacity: 0.45;
    }

    &--insert-top,
    &--insert-top:hover {
      box-shadow: 0 -3px 0 0 var(--el-color-primary);
    }

    &--insert-bottom,
    &--insert-bottom:hover {
      box-shadow: 0 3px 0 0 var(--el-color-primary);
    }

    &__head {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    &__index {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--el-fill-color-dark);
      color: var(--el-text-color-regular);
      font-size: 11px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    &__type {
      font-size: 12px;
      font-weight: 600;
    }

    &__name {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__actions {
      flex-shrink: 0;
    }

    &__summary {
      margin-top: 6px;
      padding-left: 28px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .config {
    width: 380px;
    flex-shrink: 0;
    overflow: auto;
    padding: 12px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;

    &__title {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 10px;
    }

    &__empty {
      color: var(--el-text-color-secondary);
      font-size: 13px;
      text-align: center;
      padding-top: 60px;
    }

    &__hint {
      margin-top: 4px;
      font-size: 11px;
      line-height: 1.5;
      color: var(--el-text-color-secondary);
    }
  }

  .filters {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;

    &__logic {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    &__logic-label {
      font-size: 12px;
      color: var(--el-text-color-regular);
    }

    &__logic-hint {
      font-size: 11px;
      color: var(--el-text-color-secondary);
    }

    &__actions {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
    }
  }

  .filter-group {
    padding: 8px;
    border: 1px dashed var(--el-color-primary-light-5);
    border-radius: 8px;
    background: var(--el-color-primary-light-9);
    display: flex;
    flex-direction: column;
    gap: 8px;

    &__head {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    &__title {
      font-size: 12px;
      font-weight: 600;
      color: var(--el-text-color-regular);
    }

    &__remove {
      margin-left: auto;
    }
  }

  .api-headers {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 6px;

    &__row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
  }

  .columns {
    width: 100%;

    &__item {
      margin-bottom: 8px;
      padding: 8px;
      border: 1px dashed var(--el-border-color-lighter);
      border-radius: 6px;
    }

    &__row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
  }

  .sort-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .code-area :deep(textarea) {
    font-family: Consolas, Monaco, 'Courier New', monospace;
    font-size: 12px;
    line-height: 1.6;
  }

  .js-body {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 12px;

    &__editor {
      flex: 1;
      min-width: 0;
      min-height: 0;
      display: flex;
      flex-direction: column;

      :deep(.code-editor) {
        flex: 1;
      }
    }

    &__side {
      width: 260px;
      flex-shrink: 0;
      padding: 12px;
      background: var(--el-bg-color);
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 8px;
      overflow: auto;
    }

    &__title {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 10px;
    }

    &__empty {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    &__param {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      padding: 6px 0;
      border-bottom: 1px dashed var(--el-border-color-lighter);
    }

    &__hint {
      margin-top: 12px;
      font-size: 11px;
      line-height: 1.6;
      color: var(--el-text-color-secondary);
    }
  }

  .input-defs__row {
    display: flex;
    gap: 6px;
    margin-bottom: 8px;
    align-items: center;
  }
</style>
