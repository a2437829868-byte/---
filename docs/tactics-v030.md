# V0.30 · 群英战法、兵种适性与回合演算

## 设计依据及独立原创范围
本版本仅借鉴公开策略游戏常用的分阶段卡牌事件、状态冲突与回合上限思路。
参考阅读：率土之滨官网攻略转载（[17173，2020年5月5日，战法发动顺序](https://news.17173.com/z/stzb/content/05052020/075014417.shtml)；[游民星空，2019年3月29日，来源标注官网，战法冲突规则](https://www.gamersky.com/handbooksy/201903/1168239.shtml)）。
没有复制其专有战法、卡牌描述或数值表；本游戏采用自己设计的阶段、事件、名称、概率、点数、冲突和成长机制。
所有兵种、阵势点数与事件仅是架空电子游戏规则，不能用于现实军事活动。没有武器制造或现实战术细节。

## 目录与人物风格
代码：`ui/tactics-v030.js`；专项验收：`tools/test_tactics_v030.js`。
入口 `TACTICS_V030.buildCatalog(people,HISTORICAL_TRAITS_V020)` 利用当前实任军务角色、武类人物及既有史传军务锚点选出 212 位人物（176 位武类，另 36 位）；16 种独立的通用研习战法。
主战法 ID 为 main:Pxxxx，且姓名一致时才有效。已有原局人物 ID 不变。目录在读取初始真实历史人物数据时构建，不能因升官、升属性、切换身份而重新抽出其他主战法。
83 位具名历史人物逐人明确原创题名、触发和效果；地方武官等根据实际已有军务特性锚点或初始六维计算阶段、条件、数值、概率、持续时间，不宣称有具体史实战法。目录记录题名依据、史传/演义/架空标记、既有来源链接、适性来源。关羽「义旌昭志」、赵云「常山护旌」、韩信「国士无双」、郭子仪「汾阳定心」、周瑜「江左弦歌」等均为本游戏人物意象。
显示标题与数值须直接读条目的 name/description/basis/titleBasis/anchor/aptitude。图标读既有游戏 traitBadgeV021 对应 icon ID，不使用其他游戏原画。

## 兵种进阶和适性
三类虚构循环符号：步兵克骑兵、骑兵克弓兵、弓兵克步兵。全队按各兵种实有数量加权取值，闭环差值修正最多±12%，不宣称等价于现实。
原 V0.29 十类及工坊目录不改 ID、不创造库存：步类＝乡勇/甲士/长戟兵/盾卫/精锐(重步)；弓类＝弓手/弩士；骑类＝骑卒/车士/虎贲羽林精锐。各进阶维持原维护点数、装备分组容量及军器生产等级。
名将适性根据原有人物文学或史传意象和初始六维确定三类各自点值；其余按六维（廉洁、行政、军事、悟性、外交、野心的指定游戏权重）排名，区别 A/B/C/S。适性只用于游戏计算，非史实鉴定；全队按人数加权平均，评分系数限制在0.85—1.15。任何未知编制、缺装、非法人马不能进入游戏战斗。
公开接口 `classes`、`typeClasses`、`classTypes`、`aptitudeFor(catalog,person)`、`classSummary(composition,catalog,person)`、`classCounter(a,b)`。

## 八轮事件结算
先阶段0：整备 → 被动 → 指挥；随后第1至最多8轮。每轮先检查到期状态、有限叠层增长，再依游戏节奏分排序触发主动战法（满足条件和概率）、基础行动，最后可触发追击。己方或对方虚拟阵势归零即结束。
状态用明示键，持续轮数，施加者类型和目标；同键不直接相加，取数值更强者，同值时保留较长持续时间；特定递增型如韩信每轮增长但严格封顶。负面状态可以限制主动或追击，净化移除一项状态；补益只恢复虚拟阵势、不添兵/货物。
阶段日志 type 为 trigger/pressure/restore/status/cleanse/expiry/growth/blocked，包含阶段、回合、人物所属方、技能 ID 和名称、状态键、值、有效期限、是否接受；UI同一战报不得省略实际触发与持续情况。
两方虚拟阵势从100开始，基础行动点数由 V029 游戏统计 rating、三类适性系数、循环符号与确定种子决定，最后余量差绝对值≤3判平，其余按较高虚拟阵势方胜。地表仅作为双方共同的游戏随机波动幅度。过程可重放，不执行真实地图路线或军事行动。
`TACTICS_V030.simulate({attacker,defender,seed,terrain,maxRounds,catalog})` 为只读虚拟点数演算。每边正式游戏输入仍需 V029 的 `{unit,composition,equipment,commander}`，另有 `person,profile`；不认可不同王侯冒用主战法或未获槽位技能。
`TACTICS_V030.resolve(input)` 独立适配实际虚构账本：从8轮虚拟结果取得胜负，以虚拟阵势和胜和负游戏状态计算实际损耗率 clamp(.035+(100-balance)*.0014+胜0/和.012/负.025,.035,.22)，分配到原兵种人数、实际马匹及已配发装备并验证 BATTLE_V029.formation。返回 `{ok,winner,seed,terrain,terrainName,message,attacker,defender,tactics}`，双方 `before,after,losses,experienceGain,experience,horsesBefore,horsesAfter,composition,equipment,score,summary` 与 V029 格式保持，附 tactics 的实际 rounds/events。核心调用后再次核查两方实际存在、原兵马装备容量、真实批准权限并一次原子结算；同一战报只能被记录一次。

## 武将等级（单独于军队经验）
武将起始 Lv1，最高 Lv10；累计 XP 阈值 [0,45,100,165,240,325,420,525,640,765]。实际已结算战报中具名统帅胜32、平25、负18 XP，封顶765。军队经验仍旧规则胜4、平3、负2且封顶100，两者独立，训练、发令、撤销、工坊和学习不能给武将战斗XP。
槽位 Lv1主战法1，Lv5开第2，Lv10开第3。主战法固定匹配本人；可学战法必须来自已完成权威军务研习记录。成功概率 clamp(.28+.002×悟性+.028×官学等级,.30,.80)，悟性采用完成事件时快照（若旧格式未提供，从初始名录固定值读取），同风格候选权重3、其余1，固定事件ID与世界种子生成结果。未开槽、满槽的真实研习也记入已消费事件，不可事后重复抽取。研发模块不会写入现实或外部账户。
`makeProgression({catalog,people,lookupBattle,lookupStudy,seed})` 由游戏主账本持有，不能让 UI 直接注入任意权威事件；仅接受内部查找闭包。
- 战报查找回权威对象：id、settled:true、tick、winner、attacker/defender 内有 commander/before/after，且此ID来自已核准且确已完成的游戏战报。
- 研习查找回权威对象：id、actor、tick、completed:true、path:'军事'、schoolLevel、insight（推荐快照）。
- recordBattle(actor,eventId)/recordStudy(actor,eventId) 对重复事件拒绝，profile(actor) 只读；save 返回各人物 {xp,learned,battles,studies,history}（history为按实际结算顺序的 kind/id），load 通过权威查找重放 XP/战法、拒绝不一致状态。旧 V029 无此状态则从空状态进入 Lv1，原人物身份、装备、军队技能数值不改变。

## 验证
`node tools/test_tactics_v030.js`：统计212主战法、名将不同触发与效果、身份匹配、主类映射/闭环及适性、实际权威战报才增加XP、战报去重、解锁与研习、存档重放/伪造拒绝、最多8轮、同种子重放一致、战法不越槽、输入不变、实际兵员及库存守恒。
完整浏览器、财政审批、战报界面及人口/库存/军务旧存档回归由主集成统一验收；独立模块明确不修改现有 V029 核心。
