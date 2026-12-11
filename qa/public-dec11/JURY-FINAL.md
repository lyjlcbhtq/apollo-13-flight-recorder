# Flight Recorder — Apollo 13｜Neo4j 赛制模拟评审

**79 / 100。** 这件作品最有说服力的一刻，是从同一问题中撤掉一条真实图关系，看着一项测量证据消失，再把它恢复。自由提问最容易失分。即使一张收据可以完整复验，它引用的段落仍可能答非所问。

评审日期为 2026 年 12 月 11 日，北京时间 10:53–10:59。评审人参与过 12 月 11 日的检索修订，本次另开匿名浏览器，重新拟题并测试已部署的版本。以下是模拟评分。Neo4j 在 12 月 12–16 日进行正式评审，按五项合计 100 分。[Neo4j 正式规则第 5 节](https://relate.devpost.com/rules)

| 官方维度 | 得分 | 给分和扣分依据 |
| --- | ---: | --- |
| Relate 与关联上下文（Relate and connected context） | **27 / 30** | 浏览器实际执行全文、向量、路径及出处查询。删除一条 `VERIFIED_BY` 边改变了可达记录。原生 Relate 能复验路径和引用。调查者能操作的范围有限。引擎为界面选定一条可撤的边，有些事实或人员查询没有可撤的边。要比较用户自选的另一项关系假设，往往得编辑兼容案例。 [检索和选边逻辑](../../engine/retrieval.js) · [界面实现](../../src/main.js) |
| 功能与完成度（Functionality and completeness） | **17 / 25** | 引导调查、查看出处、重跑、导出和回放组成完整流程。五条现场自由提问通过两条。另三条包含两次错误拒答和一次把相关材料判为支持。已公布的最后一次独立六题测试也有一次错误支持。这直接影响“我能用这段证据回答什么”的核心功能。 [既有测试和每组首次成绩](../../reviews/evidence-coverage.md) |
| 实用性（Usefulness） | **14 / 20** | 教师或学生可以具体区分“乘员说已装好适配器”和“任务报告记录了舱内读数”，还可交换收据核对同一结果。公开材料验证了软件和小型自编案例。尚缺真实教师、学生或研究者用它完成任务后的观察，也没有衡量整理第二份真实档案所需的人工工作。当前完整示范只有一项任务、20 个事件、7 份来源。 [案例编写格式](../../engine/CASE_FORMAT.md) · [测试报告](../TEST_REPORT.md) |
| 文档与复现（Documentation and reproducibility） | **13 / 15** | README 给出一分钟入口、确切的单文件库、浏览器内存模式缘由、离线启动、CLI、MCP 和可选模型。公开 JS、离线包内 JS 和本地构建字节一致。正式参赛页的版本说明较难跟随。核查时 Devpost 正文仍写 8 项引擎测试和 13 道回归题，未交代 12 月 11 日修订。同页有 GenHacks 专属段落，“Earlier Devpost entry” 又指回本页。读者需要进入仓库才能区分历史六题与本次版本。 [公开参赛页](https://devpost.com/software/flight-recorder-apollo-13) · [项目 README](../../README.md) · [离线检查](../evidence-coverage/offline.json) |
| 创意（Creativity） | **8 / 10** | 固定问题和起始记录、切断一条证据关系、把差异交给另一位读者复验，令历史档案中的图有了可操作的用途。可见的创新集中在这一种交互。对第二份完整档案、互相竞争的证据路径，或不同读者的调查结论，公开演示都较少。 [引导演示](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/?demo=1) · [删边前收据](baseline.json) · [删边后收据](withheld.json) |
| **合计** | **79 / 100** | |

## 从正式入口复核

公开 Devpost 页面列有 Relate by Neo4j Hackathon，提供视频、交互演示和 GitHub，并披露 Codex 与 GPT 的主要贡献。公开仓库带有必需的 `relate` 主题和推荐的 `relate-neo4j-hackathon` 主题。核对时仓库版本为 `9d7ea6b58c46a7bfacb2ccf0426a37a78eb1da73`，检索修订为 `082b1ea`。[参赛页](https://devpost.com/software/flight-recorder-apollo-13) · [被评版本](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/tree/9d7ea6b58c46a7bfacb2ccf0426a37a78eb1da73)

- **桌面实测。** Chrome 158.0.8127.108 冷启动公开 Pages。选 **Cabin air** 得到 4 条记录。点 **Withhold link** 后问题不变，剩 3 条，唯一消失的是 `co2-recovery`。点 **Restore link** 后恢复原来四条及顺序。现场查询轨迹列出 Full-text search、Vector search、Graph traversal、Source verification。此次调查只请求了项目所在域，无页面脚本错误。NASA 任务报告 §6.7 的 0.1–1.8 mm Hg 明确适用于只使用指令舱滤芯的补充配置，该读数能够独立核查。[公开应用](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/) · [NASA 任务报告印刷页 6-10](https://sma.nasa.gov/SignificantIncidents/assets/apollo-13-mission-report.pdf#page=54)
- **手机与收据。** 在独立的 390 × 844 触摸模拟窗口中选择 Cabin air、触摸删边、导出 JSON，再经 **Open file** 读回。界面确认重放 3 条出处记录。Python 原生验证器认可这份新收据的 3 条记录、2 条路径、2 次边出现，以及所排除的那条边。检查已存基线得 4 条记录、3 条路径、3 次边出现。公开 QA 的全套流程还覆盖另外三条线索、无效文件和自动导览。[公开浏览器验收](browser.json) · [手机截图](width-390.png) · [原生验证器](../../scripts/verify_receipt.py)
- **演示和交付物。** 核看仓库 MP4 的八个时间点，可见图、原始出处栏、撤边、Cypher、收据和本地模型演示。视频为 1920 × 1080、约 90 秒，有英语字幕及音轨。官方参赛页嵌入同一视频 ID。公开播放器文件的首尾各 16 KiB 与本地 MP4 对应字节相同。离线 ZIP 共 3,748,070 字节，各成员 CRC 校验通过。实际 Pages 与 ZIP 内 JS 的 SHA-256 均为 `c2d7d871080c4afd958e0283635ae97c4a1741df2173d5513c8da6ccba66273a`。公开 `.rl` 的 69,632 字节与仓库逐字节相同。可选模型本次依据录像与已存的 3/4 下一步选择成绩评分，未另行启动模型。[直接视频](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/video/) · [模型复现记录](../../reviews/local-inference.md)

## 五条自由提问

在桌面公开页面逐条粘贴下表英文并点 **Run query**。每条的预期在运行前按交付案例确定。计分要求有记录的事实得到资料支持的回答，缺失的属性得到空证据结果。问题是针对性的诊断，五次结果不代表总体准确率。[交付的记录及其来源](../../engine/archive.js)

| 原样输入 | 预期 | 本次页面输出及判定 |
| --- | --- | --- |
| Which two fuel cells lost nearly all their oxygen flow? | 燃料电池 1 和 3 | **通过。** 指出 1 和 3 并引 `fuel-flow`，与 NASA 时序 55:55:01 相符。 |
| What did the crew photograph next to the high-gain antenna after the service module separated? | 缺失的外部面板，`service-separation` | **失败。** 系统称没有段落能确定该物件的尺寸，证据栏为空。问题问的是拍摄对象。 |
| What pushed Aquarius away from Odyssey when they separated? | 对接通道内的压力，`lunar-jettison` | **失败。** 系统称证据不足且返回空记录。交付的案例与 NASA 原文均有这项事实。 |
| What was the serial number of the square cartridge that went into the improvised adapter? | 案例未记录这件物品的序列号 | **通过。** 系统明确说明档案没有该标识，证据栏为空。 |
| How many photographs of the missing exterior panel did the crew take? | 案例未记录照片张数 | **失败。** 界面引 `service-separation` 重述乘员看见并拍摄了缺失面板。收据明确写 `supported`，含 4 条记录。原生程序成功验证了其中 3 条路径的 5 次边出现。引用材料中没有照片张数。 |

NASA 的事故时序在 55:55:01 记录了燃料电池 1 和 3 的氧流量。在任务摘要的 Transearth Coast 一节，读者还可分别找到缺失面板与分离时通道压力的记载。[NASA 事故时序](https://www.nasa.gov/history/detailed-chronology-of-events-surrounding-the-apollo-13-accident/) · [NASA 任务摘要](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_13a_Summary.htm)

## 公开正文更新

北京时间 11:01，参赛者更新了三个活动共用的 Devpost 正文。11:09 重新匿名打开页面，已看见 12 月 11 日已知六题与最后六道新题的区别，以及报告射频的实例。上表保留 10:53–10:59 现场检查时的得分。[更新后的公开正文](https://devpost.com/software/flight-recorder-apollo-13)
