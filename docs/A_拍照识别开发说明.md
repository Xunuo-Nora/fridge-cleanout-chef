# A 拍照识别模块开发说明

## GitHub 协作入口与操作步骤

- 私有仓库：[https://github.com/Xunuo-Nora/fridge-cleanout-chef](https://github.com/Xunuo-Nora/fridge-cleanout-chef)，仓库所有者为 `Xunuo-Nora`，主分支为 `main`。
- 本说明的团队版本位于仓库 `docs/A_拍照识别开发说明.md`；以后优先在仓库中通过 PR 更新，本地根目录副本为本次同步版本。
- 你的首个功能分支建议命名为 `feat/a-vision`。分支由你开始开发时创建，当前不预建个人分支。
- 两位组员需要向仓库所有者提供 GitHub 用户名，由所有者在仓库 Settings → Collaborators 中邀请，接受邀请后才能克隆私有仓库。尚未发送邀请。

首次开始时，在你自己的开发目录执行：

```bash
git clone https://github.com/Xunuo-Nora/fridge-cleanout-chef.git
cd fridge-cleanout-chef
git switch -c feat/a-vision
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
git push -u origin feat/a-vision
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

你负责让系统从真实照片得到可编辑的食材清单。这是产品的核心入口：用户不必从空白表格开始输入，确认 AI 识别结果即可继续规划。第一版识别常见食材种类；数量只在清晰可见时尝试识别。照片看不到的东西不能猜出，重量不依赖视觉估算。

## 工具与开工准备

使用 Python、支持图片输入的多模态模型 API、该供应商官方 SDK 或 HTTP 客户端、Pillow 做图片解码与缩放、Pydantic 做结果校验。不要训练自己的识别模型，也不需要单独搭建 OCR 系统；包装文字先交给多模态模型处理。使用团队已有编码助手帮助写代码，但逐项核对真实返回内容。

先取得可用模型服务和密钥，查看该供应商官方文档中的图片输入格式、大小限制、结构化输出支持和超时处理。第一天先用一张图片打通最小调用，记录实际模型名称与耗时，再做封装。不要在没有确认 API 可用时先投入大量提示词调优。

## 逐步执行

### 第一步 定义识别范围与食材词表

与 B 选出约 15–20 种能覆盖初始菜谱的食材，例如鸡蛋、番茄、卷心菜、土豆、胡萝卜、豆腐、洋葱、蘑菇。维护 ingredient_catalog.json，包含英文 ID、中文名、别名和标准单位。包菜与卷心菜可以统一；不同肉类、不同蘑菇种类不应随意合并。不确定包装内容时输出待确认信息。

### 第二步 写单张图片识别函数

实现 recognize_ingredients。输入来自 C 的图片字节与 MIME 类型，支持 JPEG、PNG；不能解码或超出限制时返回明确错误。对大图保持比例缩放，不把整张图压缩到无法分辨。修正照片方向，禁止把二进制内容打印到日志。

先用提示词要求输出固定结构：

> 识别照片中可见的食材，使用提供的食材词表。只报告可见证据。看不清的品类列入 warnings，不编造。数量只有能明确计数时才填写，否则为 null。不要估重，不判断新鲜程度。所有项目 needs_confirmation=true。只返回符合给定结构的 JSON。

若供应商支持结构化输出，优先启用；否则解析 JSON 后校验。首次输出格式不合格可修正重试一次；依然失败返回 error，不把乱码交给 C。设置请求超时，超时或额度不足提供用户可理解的消息。

### 第三步 归一化和同图重复项处理

把别名转成稳定 ID。只合并能确定是同类且不重复计数的同图结果；有歧义时保留警告让用户确认。禁止为了让输出完整而给未知数量填 1。需要时提供 normalize_name 辅助函数，供 C 的手动更正使用。

### 第四步 接入确认和补拍

把单张结果交给 C 展示，让用户修改品类、数量、单位或删除误识别。补拍属于同一批食材还是新增采购不能由名称自动判断：向 C 提供待合并建议，由用户选择“替换现有数量”或“新增数量”。第一版可以逐张确认，不要求自动跨图识别同一物体。

### 第五步 独立检查后接入

准备至少 8 张自摄照片，覆盖桌面清晰图、冰箱内有遮挡、包装食物、暗光、空场景和无法辨认的场景。记录实际种类、识别结果和需要修改的地方。此为开发检查，不是专人研究或试做菜谱。

## 自己的交付物

- services/vision.py、providers/vision_client.py、prompts/vision.txt。
- data/ingredient_catalog.json，与 B 菜谱中的 ID 一致。
- scripts/demo_vision.py：例如执行 `python scripts/demo_vision.py examples/photos/clear.jpg` 能打印结构化结果。
- 至少 8 张获得使用许可或自摄的检查照片，以及简短结果记录。
- 需要的依赖、环境变量和运行说明交 C 汇总。

## 验收标准

1. C 上传真实照片后能调用你的函数，界面无需手填才能出现初始食材清单。
2. 至少三组包含多种清晰食材的演示照片能输出可用清单；每组中正确、误识别和遗漏项如实记录，不用硬编码按文件名返回答案。
3. 看不清、空场景、请求失败、错误 JSON 都不会让程序崩溃；未知数量保持 null。
4. 识别结果不能直接更新库存；必须经 C 的确认流程。
5. 日志不包含密钥或图片原始数据；记录真实耗时，不承诺未测量的准确率。

## 与 B 和 C 配合

第一天向 B 确认食材词表，向 C 提供成功、待确认、失败三份示例。第三天交可调用函数，后续接口变化保持向后兼容或同步修改。你负责修复模型返回和名称问题，C 负责上传控件、编辑表格和页面状态。

## 工具资料

- [Pydantic 官方文档](https://docs.pydantic.dev/latest/)：用于结构化字段验证。
- 视觉服务的请求写法以团队最终选定供应商的官方文档为准，不在本说明中预设模型版本。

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
