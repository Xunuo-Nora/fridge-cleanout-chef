# B 菜谱与餐单规划模块开发说明

## GitHub 协作入口与操作步骤

- 私有仓库：[https://github.com/Xunuo-Nora/fridge-cleanout-chef](https://github.com/Xunuo-Nora/fridge-cleanout-chef)，仓库所有者为 `Xunuo-Nora`，主分支为 `main`。
- 本说明的团队版本位于仓库 `docs/B_菜谱与餐单规划开发说明.md`；以后优先在仓库中通过 PR 更新，本地根目录副本为本次同步版本。
- 你的首个功能分支建议命名为 `feat/b-planner`。分支由你开始开发时创建，当前不预建个人分支。
- 两位组员需要向仓库所有者提供 GitHub 用户名，由所有者在仓库 Settings → Collaborators 中邀请，接受邀请后才能克隆私有仓库。尚未发送邀请。

首次开始时，在你自己的开发目录执行：

```bash
git clone https://github.com/Xunuo-Nora/fridge-cleanout-chef.git
cd fridge-cleanout-chef
git switch -c feat/b-planner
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
git push -u origin feat/b-planner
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

你负责把用户确认过的食材和限制变成可执行餐单。核心是让 AI 从固定菜谱中选择，并让程序检查用量与条件。先做一顿饭，保留扩展两顿的结构。菜谱可由 AI 生成，不安排真实试做；数据明确标为 AI 生成、未经实做验证。

## 工具与开工准备

使用 Python、团队已有文本模型 API、JSON 菜谱文件、Pydantic 校验和简单 Python 检索与运算。初始约 20 道菜不需要向量数据库，不必引入复杂 Agent 框架。直接用函数串起检索、规划、检查和有限重试，便于调试与展示。

第一天用固定库存验证文本模型能返回菜谱编号；模型调用封装到 providers/text_client.py。具体 SDK 与模型按团队可用服务的官方文档实现，记录实际运行版本。

## 逐步执行

### 第一步 生成固定菜谱库

先生成 5 道打通，再扩充到约 20 道。与 A 共用食材 ID；每道菜需要 recipe_id、title、base_servings、ingredients、steps、estimated_minutes、equipment、source_type 和 tested。source_type 固定 ai_generated，tested=false。每项食材包含 ingredient_id、quantity、unit、optional、staple。

可直接给生成工具的提示要求：

> 按指定食材词表生成 20 道简单家常菜，所有食材必须使用词表 ID；数量以 g、ml、piece 表示，份数以一人为基准。明确必需及可选材料、常备调料、厨具、含备料时间的总用时和步骤。食材清单与步骤一致。只输出 JSON，source_type=ai_generated，tested=false。不声称经过试做。

生成后运行数据检查：ID 唯一，必需字段齐全，数量和时间为正，单位与词表一致，步骤非空，使用的食材都已声明。步骤中的“适量”只允许用于不精确计量的常备调料，不能替代主料用量。常识检查明显异常，但不把检查等同于口味验证。

### 第二步 实现候选菜谱检索

以 ingredient_id 和数量为基础筛选，不只比较名字重合数。先排除忌口和缺少厨具的菜谱，再处理时间、份数及缺料。allow_missing=false 时不能用“买点材料”掩盖不满足条件；返回 no_match 并解释原因。

常备油盐也必须在 available_staples 中。excluded_ingredients 要同时检查主料、可选配料及调料；第一版限制整道菜，不临时发明替换配方。份量放大后不能机械沿用原用时；初版可以限制在库内支持的份数，超出时明确提示。

### 第三步 让 AI 在候选中选择

输入库存、用户条件和候选配方，要求模型只选存在的 recipe_id，解释选择原因。菜谱步骤从库里读取，避免 AI 另写一套与用料不一致的步骤。服务器验证不存在的编号或不允许的份数，拒绝虚构菜谱。

第一版每顿选一道菜即可；多道菜是后续增强。扩展多道菜时没有可靠并行烹饪调度，就按顺序合计时间，不只取最长一道的时间。

### 第四步 用程序检查数量并有限修正

实现 validator.py：按 ingredient_id 和单位汇总所有计划消耗，与库存逐项比较；剩余量由程序计算，不使用模型心算结果。不能跨单位直接相减。每顿时间分别满足 max_minutes_per_meal，整个两顿计划不能重复使用同一份库存。

发现问题时把明确错误反馈给规划步骤，最多重新规划两次。仍不通过则返回 no_match 或 needs_input。trace 记录工具动作和检查结果，例如 retrieve、select、validate、replan；不展示或要求模型内部思维过程。

### 第五步 返回稳定接口

plan_meals 只读取库存，不写数据库。返回 inventory_revision，便于 C 检查库存是否已变。usage 是预计使用量；missing 与实际可用量分开，不能把计划采购当现有库存。若允许缺料，餐单必须标记需补充后执行，C 在实际扣减时仍以现有库存为准。

## 自己的交付物

- data/recipes.json，至少 20 道结构完整的固定菜谱，允许先交 5 道供联调。
- services/planner.py、services/validator.py、providers/text_client.py、prompts/planner.txt。
- scripts/demo_planner.py 和成功、缺料、忌口、数量冲突等示例输入。
- 一个可重复执行的数据检查脚本，检查所有菜谱字段和食材 ID。
- 运行说明、所需变量、真实调用记录和已知限制交 C。

## 验收标准

1. 用固定库存能返回库内菜谱、用料、步骤、缺料和程序计算的剩余量。
2. 库存 3 个鸡蛋、两个候选菜分别需要 2 个时，不能把合计 4 个的餐单标为通过。
3. 禁用食材、缺厨具、时间不足的案例被排除或明确返回无法匹配。
4. 无匹配、错误编号、模型超时和错误格式都能返回统一业务状态。
5. 相同库存测试时不修改数据库；所有计算结果符合契约，AI 生成来源标记保留。
6. 至少覆盖正常、缺料、忌口、超时、未知单位、共享食材不足六类情况。无需真人试菜，但不得把生成内容说成已验证菜谱。

## 与 A 和 C 配合

第一天把菜谱需要的食材 ID 交 A 对齐；给 C 一份成功餐单和一份 no_match 示例。第三天交可调用规划函数。C 使用你的 usage 展示预计消耗，并在用户确认实际消耗后调用库存服务；你不直接承担界面或数据库开发。

## 工具资料

- [Pydantic 官方文档](https://docs.pydantic.dev/latest/)：用于菜谱和接口字段校验。
- 文本模型调用参数以最终选定供应商的官方文档为准；用普通 Python 运算核对数量。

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
