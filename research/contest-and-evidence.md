# Relate 黑客松核查笔记

核查于 2026 年 12 月 10 日。以下为参赛准备材料。作品的实际运行结果另见独立评审记录。

## 截止与资格

提交截止于美国太平洋标准时间 12 月 11 日星期五 18:00，对应北京时间 **12 月 12 日星期六 10:00**、UTC 12 月 12 日 02:00。评审在美国日期 12 月 12–16 日进行，主办方计划于 12 月 17 日公布结果。参赛期从太平洋时间 11 月 11 日 18:00 开始。[正式规则第 1 节](https://relate.devpost.com/rules) · [赛事日程](https://relate.devpost.com/details/dates)

个人或 1–4 人团队均可参赛，同一人只能加入一队。须年满 18 岁并达到当地成年年龄，所在地区允许参赛，且符合制裁与限制名单条款。正式规则另列 Neo4j 及关联方人员、政府机构人员、赛事筹办或评审人员，以及相应直系亲属和同住者。个人身份与居住情况须由参赛者核实。官网简介和正式规则对 Neo4j 员工的表述有差异，资格采用正式规则第 2 节。[正式规则第 1–3 节](https://relate.devpost.com/rules)

每个获奖作品领取一件硬件。一等为 Mac Studio M5 Max（64 GB / 1 TB，约 US$3,799），二等为 Mac mini M6（32 GB / 512 GB，约 US$1,499），三等为 Mac mini M6（16 GB / 256 GB，约 US$899）。仅可寄往主办方依法可配送且允许参赛的一个地址，相关税费和进口费用由收件人承担。[奖品与寄送条款](https://relate.devpost.com/rules)

## 提交材料

- 在比赛期内开始新项目，并在 Devpost 注册和提交。披露沿用的代码、开源库、第三方数据和素材，以及 AI 工具承担了哪些主要工作。参赛者对原创性和使用许可负责。[正式规则第 3–4 节](https://relate.devpost.com/rules)
- GitHub 仓库须公开且含 `relate` 主题，并维持至评审和公布结果结束。`relate-neo4j-hackathon` 是推荐主题。开源许可证也属于推荐项。[提交清单](https://relate.devpost.com/) · [正式规则](https://relate.devpost.com/rules)
- README 应说明目标使用者、哪些关系帮助完成什么任务、实际使用 Relate 的模式和选择理由、安装和演示命令，以及持久化图的具体路径。提交包应让评委直接检查图并重跑核心查询。[提交清单及 README 要求](https://relate.devpost.com/)
- 赛事概览要求 1–2 分钟演示视频，正式规则同时接受可工作的演示链接。提交一支 60–120 秒、免登录观看的本人录制视频可同时满足两处要求。若使用付费模型，注明提供商、模型及评委填写自有密钥的位置。[赛事概览](https://relate.devpost.com/) · [正式规则第 4 节](https://relate.devpost.com/rules)

## 评审如何给分

| 官方维度 | 满分 | 本项目可提供的可复核证据 |
| --- | ---: | --- |
| Relate 与关联上下文 | 30 | 浏览器中实际运行 Cypher，再从原生图单独查询路径。保持输入文本和检索种子相同，排除一条连接后展示哪些证据仍可到达。 |
| 功能与完成度 | 25 | 用公开数据端到端完成一次提问、证据核对、导出或交接。对缺乏依据的请求给出明确反馈。 |
| 实用性 | 20 | 以一位课堂教师或事故复盘人员的问题为起点，把可核查的材料带到讲义或复盘记录。 |
| 文档与复现 | 15 | 在独立目录按 README 的命令启动，再核对图规模及参考查询。 |
| 创意 | 10 | 展示控制同一条边如何改变证据链，以及这为什么改变使用者的判断。 |

此表右栏是本项目的评审建议。官方评分只有左栏五项，具体给分和并列重评由主办方决定。[正式评分细则](https://relate.devpost.com/rules)

## 核实 Relate 发行物

- 上游为 `relatedb/relate`，Apache-2.0。12 月 8 日发布的 `v1.6.0` 同时提供 Windows 二进制、Python wheel 和 WASM 压缩包。npm 实际包名为 `@relate/relate-wasm`，Python 分发名为 `relate-db`。[固定版本及发行附件](https://github.com/relatedb/relate/releases/tag/v1.6.0) · [固定版本 README](https://github.com/relatedb/relate/blob/v1.6.0/README.md) · [npm 固定版本元数据](https://registry.npmjs.org/@relate%2frelate-wasm/1.6.0)
- 官方浏览器 API 的内存模式是 `new RelateDb()`。命名的 OPFS 持久化库需要专用 Worker。官方能力表将直接打开宿主文件系统里的 `.rl` 标为不支持，因此开发者要分别注明浏览器工作图和交付用原生单文件库的用途，再用相同的查询验证语义一致。[浏览器嵌入指南](https://relatedb.ai/docs/guides/embed/browser/) · [WASM API 能力表](https://relatedb.ai/docs/reference/api/wasm/#capabilities)
- 原生 `.rl` 是单文件存储。评委可用 `relate info --database <file.rl>` 检查元数据，再用 `relate --load <file.rl> "MATCH (n) RETURN count(n) AS nodes"` 独立查询。字节校验值能确认所下载的交付文件，查询则验证可用性。[存储布局与检查命令](https://relatedb.ai/docs/guides/storage/choose-a-store-layout/)

## 题材的边界

Apollo 13 in Real Time 已有按任务时刻回放、搜索任务记录的交互档案。本届公开作品也已出现浏览器来源追踪、便携图和智能体活动记录。Flight Recorder 的可检验差异是让使用者查看一条有出处的关系怎样改变可检索的证据，并把结果交给另一位调查者或代理。公开作品列表是核查日的快照，不用于估算获奖概率。[Apollo 13 in Real Time](https://apolloinrealtime.org/13/) · [本届作品展示](https://relate.devpost.com/project-gallery)

NASA 的事故时序汇总和事后调查委员会报告适合交叉核对。委员会报告的出版日为 1970 年 6 月 15 日，NTRS 标注允许公开使用。呈现事后归因时应标明来源类型，以免将复盘结论误呈为当班人员当时已知的事实。个别图像或音视频的权利和署名另按原始资产条目核对。[NASA 事故时序](https://www.nasa.gov/history/detailed-chronology-of-events-surrounding-the-apollo-13-accident/) · [NASA 调查报告及权利说明](https://ntrs.nasa.gov/citations/20170000913) · [NASA 素材使用说明](https://www.nasa.gov/nasa-brand-center/images-and-media/)
