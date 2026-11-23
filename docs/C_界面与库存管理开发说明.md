# C 界面与库存管理模块开发说明

## GitHub 协作入口与操作步骤

- 私有仓库：[https://github.com/Xunuo-Nora/fridge-cleanout-chef](https://github.com/Xunuo-Nora/fridge-cleanout-chef)，仓库所有者为 `Xunuo-Nora`，主分支为 `main`。
- 本说明的团队版本位于仓库 `docs/C_界面与库存管理开发说明.md`；以后优先在仓库中通过 PR 更新，本地根目录副本为本次同步版本。
- 你的首个功能分支建议命名为 `feat/c-ui-inventory`。分支由你开始开发时创建，当前不预建个人分支。
- 两位组员需要向仓库所有者提供 GitHub 用户名，由所有者在仓库 Settings → Collaborators 中邀请，接受邀请后才能克隆私有仓库。尚未发送邀请。

首次开始时，在你自己的开发目录执行：

```bash
git clone https://github.com/Xunuo-Nora/fridge-cleanout-chef.git
cd fridge-cleanout-chef
git switch -c feat/c-ui-inventory
```

HTTPS 克隆需要使用 GitHub 支持的登录方式，例如 GitHub Desktop 登录或已配置的凭据；不要输入 GitHub 网站密码作为 Git 密码，不要把 token 写进仓库 URL。也可在 GitHub Desktop 克隆并创建同名分支。

每次开工先确认当前分支及本地修改，再获取团队更新：

```bash
git status
git fetch origin
git merge origin/main
```

如有未提交修改，先提交或妥善保存再合并。遇到冲突按文件责任人协商，禁止用强推覆盖他人的工作。完成一小项可验证功能后：

```bash
git status
# 逐个添加本次负责的文件，例如 git add services/vision.py
git add <本次修改的文件路径>
git commit -m "说明本次完成的功能"
git push -u origin feat/c-ui-inventory
```

把 `<本次修改的文件路径>` 替换为真实文件名，不能原样执行。推送后在仓库 Pull requests → New pull request，base 选 `main`，compare 选自己的功能分支。正文说明完成内容、如何运行验证、接口变化和未完成事项。由另一位成员阅读后合并；当前是团队约定，未配置强制分支保护。

合并后更新本地 main，下一个任务从最新 main 新建分支：

```bash
git switch main
git pull --ff-only origin main
# 例如下一项任务改用 feat/a-vision-errors 等新名称
```

共享的 `contracts.py`、依赖和食材 ID 变更必须在 PR 中注明，并通知受影响成员。不要提交 `.env`、API 密钥、数据库、虚拟环境或其他课程作业；本仓库仅放这个项目。当前仓库为协作初始化状态，实际识别、规划和界面代码仍由三人按各自说明开发。

## 目的与完成后的体验

你负责做出用户真正能操作的原型，并让 A 的识别与 B 的规划连成完整流程。你的工作包含界面、输入校验、状态管理、数据库和集成，不是专职测试或资料整理。

用户应能完成：上传或拍照 → 看见识别清单 → 修改并确认分量 → 设置条件 → 查看餐单 → 确认实际消耗 → 看见更新后的库存。刷新后已确认库存仍保留，重复点击不能重复扣减。

## 工具与开工准备

使用 Python 和 Streamlit 搭建界面，SQLite 保存本地单用户演示数据，Pydantic 定义共享契约。界面临时状态用 st.session_state，已确认库存不能只放在内存。第一版本地运行，无需单独部署前后端或实现账号。

建议由你建立 requirements.txt，最小依赖包括 streamlit、pydantic、python-dotenv，再合并 A/B 的模型 SDK 与 Pillow。用 Python 虚拟环境安装；团队首次成功运行后记录版本。建立 .gitignore，排除 .env、真实密钥、本地数据库和临时上传文件。

预期启动步骤写入 README：

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

以上命令用于待开发原型，不是已经交付的程序。Windows 用户补充对应虚拟环境激活命令。

## 逐步执行

### 第一步 建立骨架和接口

先建立 app.py、contracts.py、services/inventory.py 和目录结构。把三份文件的公共契约写成类型定义，与 A/B 确认。先用明确标注的示例返回值开发界面，真实服务准备好后替换函数调用；不要求 A/B 等完整页面才开始。

### 第二步 做上传与食材确认页面

提供拍照和图片上传两个入口，上传照片同样属于真实图片识别。使用 st.camera_input、st.file_uploader，提供图片预览和识别按钮。相机权限不可用时允许上传已拍照片，不以纯手动录入替代核心入口。

识别后显示可编辑表格：食材名、数量、单位和删除选项。保留 null 为待填写状态，不能默认变成 0。允许修正错误名称、补加漏识别食材。使用确认按钮提交，识别返回本身不得写库存。

已存在同类食材时让用户选择“替换当前数量”或“追加新购买数量”，默认不直接累加。尤其同一冰箱重复拍照可能拍到同一个鸡蛋，不能当新增库存。

### 第三步 做需求与餐单页面

提供人数、每顿可用时间、厨具、忌口、常备调料和餐数选项。第一版餐数固定为 1，B 支持后开放 2。调用 B 前检查非负数量、合法单位和未知食材处理；保留用户输入，失败时不清空整个页面。

结果按餐展示菜名、步骤、预计用量、缺料、预计剩余量和配方标记。预测剩余量与当前库存明确区分。no_match 显示原因及可修改条件，error 显示重试入口。实际调用过程可在折叠区展示 trace，避免把大量开发信息塞进主界面。

### 第四步 实现 SQLite 持久化

建议表：inventory（食材 ID、名称、数量、单位），metadata（库存 revision），consumption_events（plan_id、meal_id、实际用量和时间）。plan_id 与 meal_id 的组合必须唯一。每次成功保存库存或扣减都增加 revision。

commit_consumption 在同一个数据库事务中完成以下动作：检查是否已确认、比对 expected_revision、重新核对实际用量、扣减库存、写入确认记录、增加 revision。任一步失败均回滚。重复确认返回 already_committed，不再扣减；库存版本变化返回 conflict，让界面重新加载并要求用户核对。库存始终不得为负。

用户确认实际消耗时可以调整数量；库存不足则拒绝提交。对于两顿计划，第一顿完成后更新版本，第二顿提交前用最新库存重新验证，不盲用整个原餐单的旧版本。取消、重新生成和只浏览餐单都不能扣库存。

### 第五步 管理界面状态与联调

把流程状态保存在 session_state，例如 uploaded_image、recognition_result、inventory_snapshot、plan_result。使用明确按钮或表单触发识别与规划，避免每次修改一个控件都重复调用付费 API。照片变化后清除旧识别结果；已确认库存变化后旧餐单标为需要重新检查。禁用正在处理的提交入口。

刷新后从 SQLite 恢复已保存库存。注意 session_state 不等同于永久保存；照片和未确认表单可以不跨刷新保留。最终将示例模式与真实模式明确分开，并用真实模式完成演示。

## 自己的交付物

- app.py、contracts.py、services/inventory.py 和必要页面组件。
- 数据库初始化及演示数据重置方式，重置操作需用户确认，仅针对本地演示数据。
- requirements.txt、.env.example、.gitignore、README.md，写清启动、配置、运行范围和限制。
- 一段 3–5 分钟完整操作录屏或可现场复现的演示脚本。
- 集成检查记录；各模块缺陷交对应负责人修复，不由你包办全部模型逻辑。

## 验收标准

1. 按 README 从新环境安装后能够启动，不依赖你电脑里的私有绝对路径。
2. 用户能上传真实照片并经过 A 的真实识别，修改清单后调用 B 的真实规划。
3. 必填数量缺失时不能进入不可靠的用量规划；错误或无匹配时页面不崩溃且输入保留。
4. 保存后的库存刷新页面仍存在；取消做饭不扣减，重复确认只扣一次。
5. 两个页面持有不同版本库存时，旧版本提交被拒绝或要求重新确认，不能覆盖新数据。
6. 页面中的 AI 生成菜谱标记可见；不把示例回放当作实时模型效果。
7. 完成正常、识别失败、无匹配、重复点击、库存冲突五种演示，检查由三人共同执行。

## 与 A 和 B 配合

第一天发布 contracts.py 草稿，向 A/B 索要示例数据和所需环境变量。第三天前用示例做好页面；第 4–5 天接入真实模块。接口报错优先判断是数据契约、模型输出还是页面状态问题，按归属分配修复。

你负责汇总依赖与启动说明，但 A/B 各自提供真实可运行命令和配置需求。发布和公共托管不在第一版范围，先完成本地演示。

## 工具资料

- [Streamlit 拍照输入](https://docs.streamlit.io/develop/api-reference/widgets/st.camera_input)：用于获取摄像头照片。
- [Streamlit 状态管理](https://docs.streamlit.io/develop/api-reference/caching-and-state/st.session_state)：用于同一会话的页面状态，不能替代数据库持久化。
- [Python SQLite](https://docs.python.org/3/library/sqlite3.html)：用于本地库存数据库及事务。
- [Pydantic](https://docs.pydantic.dev/latest/)：用于共同接口模型。

## 共同范围与开发约定

本项目是 Fridge Cleanout Chef 课程原型。必须保留照片识别作为主要入口：上传或拍照 → 识别食材 → 用户确认种类与分量 → 生成餐单 → 程序检查用量 → 用户确认实际使用 → 更新库存。第一版支持一顿饭，稳定后扩展两顿；不做登录、支付、购物平台接入或食物新鲜度判断。菜谱可由 AI 预先生成，保存为固定数据，注明未经实做验证，不要求真实试菜。

默认采用一个 Python 项目，界面使用 Streamlit，模块之间直接调用 Python 函数，不分别部署三个服务。模型供应商和具体模型由 A、B 在第一天选择团队已有额度、能实际调用的服务；图片模型必须支持图片输入。不要把模型名称和 API 地址散写在业务代码中。若团队已有技术栈，先共同确认再整体替换。

统一在克隆得到的 `fridge-cleanout-chef/` 仓库根目录开发，不再另建 `final project/fridge-chef/`。以下业务代码均为待开发文件，不代表它们已经存在：

```text
app.py                         C  界面入口
contracts.py                   C  维护，ABC 共同确认字段
services/vision.py             A  图片识别
services/planner.py             B  餐单规划
services/validator.py           B  数量及条件检查
services/inventory.py           C  库存与确认记录
providers/vision_client.py     A  图片模型调用
providers/text_client.py       B  文本模型调用
prompts/vision.txt              A
prompts/planner.txt             B
data/ingredient_catalog.json   A  维护，B 提供菜谱所需名称
data/recipes.json              B
scripts/                       各自的独立运行示例
examples/                      接口示例与演示照片
requirements.txt               C  汇总各自依赖
.env.example                   C  只放变量名和占位值
README.md                      C  汇总各自运行说明
```

第一天 C 建好项目骨架与契约，A、B 同时做独立调用验证。三人确认相同 Python 小版本；安装后记录实际可运行依赖版本。各人只改自己负责的文件，共享字段变更先通知另外两人。密钥放环境变量或本地 `.env`，不提交 Git，不放入截图和运行日志。

## 三人共用的数据接口

下列字段是初始契约，三份说明保持一致。由 C 落到 `contracts.py`，建议用 Pydantic 做输入输出验证。函数最终返回可转换为 JSON 的字典或模型，不把一大段自然语言当接口。

```python
# A 提供
recognize_ingredients(image_bytes: bytes, mime_type: str) -> dict
# B 提供
plan_meals(inventory: dict, preferences: dict) -> dict
# C 提供
load_inventory() -> dict
save_inventory(items: list, expected_revision: int) -> dict
commit_consumption(plan_id: str, meal_id: str,
                   expected_revision: int, actual_usage: list) -> dict
```

识别结果示例，所有结果必须经过用户确认才能入库：

```json
{"status":"ok","items":[{"ingredient_id":"egg","name":"鸡蛋","quantity":3,"unit":"piece","needs_confirmation":true},{"ingredient_id":"tofu","name":"豆腐","quantity":null,"unit":"g","needs_confirmation":true}],"warnings":["豆腐重量需手动确认"]}
```

确认后的库存和需求示例：

```json
{"revision":1,"items":[{"ingredient_id":"egg","name":"鸡蛋","quantity":3,"unit":"piece"},{"ingredient_id":"tomato","name":"番茄","quantity":300,"unit":"g"}]}
```

```json
{"servings":1,"meal_count":1,"max_minutes_per_meal":20,"equipment":["pan"],"excluded_ingredients":[],"available_staples":["oil","salt"],"allow_missing":false}
```

餐单返回格式示例仅用于接口联调，不是已验证菜谱：

```json
{"status":"ok","plan_id":"p001","inventory_revision":1,"meals":[{"meal_id":"m001","estimated_minutes":15,"dishes":[{"recipe_id":"r001","title":"番茄炒蛋","servings":1,"steps":["按配方备料","按配方烹饪"]}],"usage":[{"ingredient_id":"egg","quantity":2,"unit":"piece"},{"ingredient_id":"tomato","quantity":200,"unit":"g"}],"missing":[]}],"remaining":[{"ingredient_id":"egg","quantity":1,"unit":"piece"},{"ingredient_id":"tomato","quantity":100,"unit":"g"}],"warnings":["AI 生成配方，未经实做验证"],"trace":[{"step":"validate","result":"passed"}]}
```

统一规则：

- `ingredient_id` 为稳定英文标识；显示名称可用中文。单位使用 `piece`、`g`、`ml`，不要直接计算“盒”“半颗”。盒装重量让用户确认，重量与个数之间不得无依据换算。
- `null` 表示未知数量，不能当作 0；未知数量食材必须补全或明确排除后才进入规划。未收录的食材可以显示并更正，但不得猜测映射到错误品类。
- 常备调味料只采用用户确认的 `available_staples`；仍检查忌口。它们在第一版不做精确库存扣减。
- 业务状态使用 `ok`、`needs_input`、`no_match`、`error`。非成功结果至少含 `status`、`message`、`warnings`，C 不应直接读取不存在的餐单字段。
- B 的 `remaining` 是整个计划完成后的预测，不是数据库库存。多顿饭按每顿实际消耗独立确认，未做的不能先扣。
- 开发可以使用示例结果，但最终演示必须接通真实图片识别与真实规划调用；回放模式如保留，必须明确标注。

## 共同进度节点

按 10 个工作日建议排期，不是课程截止日期：第 1 天确定契约及模型；第 2–3 天各模块独立运行；第 4–5 天接通照片到餐单的一顿饭版本；第 6–7 天接通库存确认并修复异常；第 8–9 天完善、可选扩展两顿饭；第 10 天冻结代码、录制演示和汇总说明。时间紧时缩小菜谱数量和餐单数量，不取消拍照识别。

测试由各自开发者负责，不设专职测试人员。最终三人一起完成正常流程、缺料、识别失败、库存变化和重复确认检查。提交模块时必须附运行命令、所需环境变量、输入输出示例和已知限制，不能只交截图。
