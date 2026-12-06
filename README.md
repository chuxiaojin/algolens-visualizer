# AlgoLens（算法可视实验室）

> 面向有编程基础初学者的数据结构与算法“代码—内存—状态机”三联同步可视化学习平台。

## 核心特性

1. **单源 `@step` 锚点驱动的代码—动画同步**：以带 `@step:` 锚点注释的四语言代码（默认 C++，可切换 Python / Java / JavaScript）为唯一行号权威来源；切换模式（如二分左闭右开、十大经典排序切换算法、DP 四阶段演进）或打开破坏性实验开关时，代码面板同步切换为对应真实代码变体，并用红框高亮 `@bug` 错误行。
2. **全书 6 阶段 21 个专题覆盖与子小节展开**：
   - **阶段 1**：迭代 vs 递归（含普通/迭代/斐波那契/缺终止条件栈溢出）、时空复杂度、数字编码（原/反/补码）`*[选学]`、字符编码（UTF-8）`*[选学]`
   - **阶段 2**：数组与列表扩容、单/双/环形链表（含先断前驱内存泄漏开关）、CPU L1 Cache 局部性 `*[选学]`、栈与环形数组队列
   - **阶段 3**：哈希表（链式地址、开放寻址线性/平方探测、Tombstone 懒删除开关、0.75 Rehash）
   - **阶段 4**：二叉树四种遍历、二叉树数组双视图、BST（值域区间/度 2 删除/斜树退化）、AVL 四种旋转慢放 `*[选学]`、堆与 Top-k
   - **阶段 5**：交互式建图画布 ↔ 邻接矩阵 ↔ 邻接表三视图联动、BFS/DFS 与 `visited` 死循环开关
   - **阶段 6A**：二分查找（`[i,j]`/`[i,j)`/左边界/`i=m` 死循环开关）、十大经典排序（十种独立代码变体 + `_A/_B` 稳定性验证）
   - **阶段 6B**：分治（汉诺塔/前中序建树）、回溯（N 皇后/全排列/子集和）、动态规划（0-1 背包递归树 → 记忆化 → 二维 DP 表与回溯 → 一维滚动数组正序误选检测 + 编辑距离）、贪心与失效反例台
3. **基于执行轨迹动态生成的练习闭环**：预测下一步挑战与填表题答案直接从当前输入运行轨迹实时计算，支持关键分支自动暂停，并自动记录错题至遗忘曲线复盘本；填空题支持等价写法规范化匹配。
4. **双轨代码实验沙盒**：
   - **默认浏览器 Web Worker JS 零权限沙盒**：提供 `al.trackArray(...)` 基于 ES6 `Proxy` 自动捕获数组读取与写入并自动推导源码行号，无需手写 `al.step`，同时支持 `while(true)` 超时强杀后回放最后 50 步现场。
   - **可选本机 C++20 / Python 受信任执行模式**：出于本地安全防护，服务端默认关闭本机编译/进程执行并校验白名单 Origin 与会话防伪令牌（`x-algolens-token`）；如需本地测试 C++20（`vswhere.exe` 自动发现 VS 编译工具链）或 Python `sys.settrace` 自动追踪，可显式设置环境变量 `ALGOLENS_ENABLE_LOCAL_NATIVE_SANDBOX=1` 启动服务。
5. **步骤讲解助手**：默认由本地运行态**规则诊断引擎**结合当前代码行、变量快照变化与调用栈深度生成解析；配置环境变量 `ALGOLENS_LLM_API_KEY` 后可无缝升级为在线 LLM 模型讲解。

## 技术栈

- **前端**：React 19 · TypeScript · Vite · Zustand + Immer · Monaco Editor · D3 · Framer Motion
- **后端**：Fastify · SQLite（本地学习进度 / 错题本 / 笔记持久化）
- **测试**：Vitest · 自定义全链路端到端校验脚本（`scripts/verify_e2e.mjs`）

## 目录结构

```text
algolens/
├── src/                # 前端工作台、可视化渲染器与核心追踪引擎
├── server/             # Fastify 后端 API、SQLite 持久化、安全沙箱调度与规则/LLM 解析
├── lessons/            # 21 节课程指南与元数据
├── cpp_sandbox/        # 可选 C++20 流式追踪头文件
├── python_sandbox/     # 可选 Python sys.settrace 自动追踪器
├── scripts/            # 课程同步、校验、启动脚本与端到端校验
└── tests/              # 核心引擎、属性测试与单源锚点不变量测试
```

## 快速启动

### 方式一：通用命令行启动

```bash
npm install
npm run build
npm start
```

或开发模式下分别启动后端与前端：

```bash
npm run dev:server
npm run dev
```

### 方式二：Windows 一键启动脚本

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start_platform.ps1
```

启动后访问 `http://127.0.0.1:8788` 即可开始使用。

### 可选环境变量

- `ALGOLENS_ENABLE_LOCAL_NATIVE_SANDBOX=1`：开启本地 C++20 / Python 原生沙箱执行（默认关闭）。
- `ALGOLENS_LLM_API_KEY`：配置后将步骤讲解助手升级为在线 LLM 模型讲解（默认使用本地规则引擎）。
- `PORT`：自定义后端监听端口（默认 `8788`）。

## 常用校验与测试命令

```powershell
npm run validate:lessons   # 校验全部 21 个专题配置与多语言模板
npm test                   # 运行 Vitest 单元测试与属性/行号不变量测试
npm run build              # TypeScript 类型检查 + Vite 生产打包
npm run verify:e2e         # 启动后端并执行安全校验与全链路端到端测试
```
