# -*- coding: utf-8 -*-
"""Build a fictional cross-dynasty cast while preserving every existing ID/seat.

The names are curated from pre-Republic Chinese history or the historical
Romance tradition. Region is an in-game posting affinity, not a biographical
claim about birthplace. Era and source are broad reading references. Role,
age, skill numbers, political allegiance, and relationships are scenario
design, not historical office assignments or historical psychological claims.
"""
import hashlib
import json
from pathlib import Path
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
SOURCES={
    "先秦":"https://zh.wikisource.org/wiki/史記",
    "秦汉":"https://zh.wikisource.org/wiki/漢書",
    "东汉":"https://zh.wikisource.org/wiki/後漢書",
    "汉末三国":"https://zh.wikisource.org/wiki/三國志",
    "魏晋":"https://zh.wikisource.org/wiki/晉書",
    "南北朝":"https://zh.wikisource.org/wiki/南史",
    "隋唐":"https://zh.wikisource.org/wiki/舊唐書",
    "五代":"https://zh.wikisource.org/wiki/舊五代史",
    "两宋":"https://zh.wikisource.org/wiki/宋史",
    "元朝":"https://zh.wikisource.org/wiki/元史",
    "明朝":"https://zh.wikisource.org/wiki/明史",
    "清朝":"https://zh.wikisource.org/wiki/清史稿",
    "三国演义":"https://zh.wikisource.org/wiki/三國演義",
}
# Format era|profile archetype|regional posting tags (not actual birthplaces)|names.
# Select all early fixed officeholders first, then county seats from these pools.
CATALOG=r"""
先秦|治|青州 豫州|管仲 晏婴 子产 李悝 申不害 商鞅 西门豹 田文 吕不韦 蔺相如
先秦|谋|直隶 豫州 荆州 并州|苏秦 张仪 公孙衍 鬼谷子 范雎 蔡泽 伍子胥 范蠡 文种 百里奚 蹇叔 由余 李斯 陈轸 赵胜 黄歇 魏无忌 豫让
先秦|文|兖州 青州 豫州|孔丘 孟轲 荀况 墨翟 庄周 韩非 屈原 宋玉 公孙龙 惠施 吕尚
先秦|治|直隶|郑国 李冰
先秦|武|直隶 并州 豫州 荆州 青州|白起 王翦 王贲 蒙恬 蒙骜 李信 章邯 司马错 尉缭 廉颇 李牧 庞煖 赵奢 乐毅 田单 孙武 孙膑 吴起 司马穰苴 田忌 匡章 养由基 伍奢 晋鄙
秦汉|治|直隶 冀州 豫州|萧何 曹参 陈平 张苍 申屠嘉 周昌 陈万年 薛宣 朱博 何武 龚遂 尹翁归 黄霸 京房 萧望之 翟方进 匡衡 王嘉 陈咸 张敞 赵广汉
秦汉|谋|直隶 豫州 荆州|张良 蒯通 郦食其 陆贾 娄敬 叔孙通 随何 贾谊 晁错 董仲舒 东方朔 主父偃 公孙弘 严助 杨恽 杜延年 魏相 丙吉 霍光 金日磾 石奋 石庆 史高 王商 苏武 张骞
秦汉|治|直隶|桑弘羊
秦汉|廉|直隶 兖州|汲黯 张汤 赵禹 张释之 于定国 路温舒
秦汉|文|益州 直隶|司马迁 司马相如 扬雄 刘向 刘歆 司马谈
秦汉|武|直隶 凉州 雍州 并州|韩信 周勃 灌婴 英布 彭越 卢绾 樊哙 夏侯婴 靳歙 曹无伤 周亚夫 陈豨 纪信 陈平 霍去病 卫青 李广 李陵 李敢 赵充国 傅介子 公孙贺 公孙敖 张次公 路博德 韩安国 李广利 程不识 李蔡 赵破奴 冯奉世 许延寿 周昌 任安 段会宗
东汉|治|直隶 冀州 兖州 荆州|刘秀 邓禹 冯异 寇恂 卓茂 杜诗 任延 第五伦 钟离意 宋均 郭伋 廉范 刘宽 朱晖 陈寔 陈纪 荀淑 袁安 杨震 杨秉 杨赐 杨彪 李固 杜乔 陈蕃 窦武 范滂 李膺 郭泰 蔡邕 郑玄 贾逵 班固 班彪 傅毅 蔡伦 崔骃 崔瑗 马融 张衡 许慎 王充 王符 荀悦 张奂 盖勋
东汉|廉|直隶 青州 荆州|鲍昱 鲍宣 宋弘 侯霸 韩棱 祭彤 薛包 黄琼 庞参 陈球 桥玄 许劭
东汉|武|凉州 雍州 幽州 并州|班超 马援 耿弇 吴汉 岑彭 贾复 王霸 盖延 銚期 祭遵 景丹 朱祐 刘隆 马武 耿纯 伏俊 臧宫 傅俊 任光 邳彤 刘植 万脩 坚镡 王常 李忠 马成 刘茂 邓训 窦固 窦宪 耿恭 班勇 段颎 皇甫嵩 朱儁 傅燮 卢植 公孙瓒
汉末三国|治|豫州 冀州 兖州 并州|曹操 曹丕 曹叡 荀彧 荀攸 钟繇 华歆 王朗 王修 陈群 陈矫 陈泰 刘晔 贾诩 程昱 郭嘉 董昭 蒋济 刘放 孙资 辛毗 辛评 崔琰 毛玠 司马朗 司马孚 司马懿 司马师 司马昭 司马炎 何晏 夏侯玄 傅嘏 李丰 桓阶 温恢 杨阜 苏则 张既 杜畿 杜恕 袁涣 国渊 梁习 王凌 王昶 毌丘俭 诸葛诞 吕虔 韩暨 高柔 王观 满宠 刘馥 田豫 贾逵 牵招 徐邈 卫觊 张邈 张超 鲍信 袁绍 袁术 沮授 田丰 许攸 逢纪 审配 郭图 陈宫
汉末三国|廉|冀州 青州 徐州 兖州|邴原 管宁 孔融 陶谦 陈登 陈珪 糜竺 糜芳 华佗 祢衡 赵岐 郑泰 王祥 王览 刘虞 简雍 田畴
汉末三国|治|益州 荆州|刘备 诸葛亮 法正 庞统 蒋琬 费祎 董允 李严 刘巴 黄权 吴懿 秦宓 杜微 许靖 许慈 胡潜 孟光 来敏 尹默 李譔 谯周 陈震 董和 邓芝 宗预 伊籍 马良 马谡 向朗 向宠 杨仪 廖立 李恢 吕乂 王连 杨洪 韩暨 黄皓 陈祗 樊建 罗宪 姚伷 霍峻 辅匡
汉末三国|治|荆州|刘表 蒯良 蒯越 蔡瑁 刘璋 张松 刘琦 刘琮 韩嵩 王粲 傅巽 宋忠 韩馥
汉末三国|治|扬州 徐州 荆州|孙权 孙策 孙坚 张昭 张纮 顾雍 步骘 陆逊 鲁肃 周瑜 虞翻 诸葛瑾 诸葛恪 张温 陆绩 陆瑁 陆抗 骆统 吾粲 薛综 严畯 程秉 阚泽 胡综 滕胤 陈表 是仪 朱据 潘濬 吕范 徐详 诸葛融 吕据 孙皎 孙奂 孙桓 孙韶 孙邻 顾谭 顾承 朱治 朱然 周鲂 张悌 张休 丁固 胡恺
汉末三国|武|冀州 兖州 豫州 青州 幽州|夏侯惇 夏侯渊 曹仁 曹洪 曹休 曹纯 曹真 张辽 张郃 徐晃 于禁 乐进 李典 许褚 典韦 庞德 曹彰 文聘 李通 臧霸 孙观 尹礼 昌豨 张绣 魏续 宋宪 侯成 成廉 高顺 吕布 张燕 公孙越 公孙范 公孙续 麴义 颜良 文丑 韩猛 高览 淳于琼 李傕 郭汜 樊稠 张济 胡轸 华雄 吕岱 郭淮 郝昭 邓艾 钟会 文鸯 王基 杨秋 成宜 梁兴 侯选 程银 李堪 马玩 张横 韩遂 马超 马腾 马岱 韩德 徐质 贾充
汉末三国|武|益州 荆州|关羽 张飞 赵云 黄忠 魏延 陈到 廖化 王平 张翼 张嶷 句扶 刘封 关平 关兴 张苞 黄崇 马忠 傅佥 姜维 王浑 柳隐 李球 诸葛瞻 关索 张南 冯习 吴班 吴兰 雷铜 陈式 龚都 刘辟 张任 严颜 张翼 霍弋 孟获 祝融 鄂焕 王平 糜芳
汉末三国|武|扬州 荆州 徐州|太史慈 甘宁 吕蒙 黄盖 程普 韩当 丁奉 徐盛 蒋钦 周泰 陈武 董袭 凌统 凌操 潘璋 马忠 全琮 朱桓 宋谦 朱然 周善 贺齐 吕蒙 步协 施绩 孙瑜 孙翊 孙河 孙匡 孙朗 孙贲 孙辅 苏飞
汉末三国|武|徐州 并州 荆州|曹豹
魏晋|治|并州 冀州 兖州 扬州|张华 杜预 裴秀 羊祜 山涛 王戎 王衍 阮咸 阮籍 嵇康 向秀 乐广 裴楷 潘岳 陆机 陆云 卫瓘 傅玄 傅咸 何曾 荀勖 华表 华峤 刘毅 李含 孙楚 羊玄之 温峤 王导 王敦 谢安 王羲之 谢尚 谢玄 庾亮 庾翼 王恭 桓玄 郗鉴 刘琨 祖逖 桓温 谢奕 习凿齿 葛洪 孙绰 王隐 陈寿 范晔
魏晋|治|凉州|张轨 张寔 张茂 张骏 张重华 张天锡
魏晋|治|扬州|王浑
魏晋|武|并州 幽州 扬州|王濬 陶侃 桓石虔 桓冲 石勒 苻坚 王猛 刘裕 刘牢之 北宫纯 马隆 周处 文俶 邹湛 唐彬 王弥 刘曜 刘渊 慕容垂 慕容恪 慕容皝 拓跋珪
南北朝|治|扬州 荆州 青州 冀州|谢灵运 沈约 任昉 范云 王俭 徐勉 周舍 徐陵 庾信 萧统 萧子显 王诫 王僧虔 祖冲之 何承天 顾野王 萧道成 陈庆之 崔浩 高允 李冲 元晖 崔亮 崔光 酈道元 贾思勰 颜之推 王通 魏收 温子升 邢邵 苏绰 苏威 王褒
南北朝|武|幽州 并州 冀州 扬州|檀道济 王镇恶 到彦之 朱龄石 韦睿 曹景宗 吕僧珍 裴邃 裴果 羊侃 陈霸先 周文育 侯安都 吴明彻 萧摩诃 王僧辩 高长恭 斛律光 高敖曹 彭乐 贺拔岳 独孤信 李弼 于谨 达奚武 杨忠 韦孝宽 韩擒虎 贺若弼 史万岁 杨素
隋唐|治|直隶 雍州 豫州 冀州|房玄龄 杜如晦 魏征 长孙无忌 褚遂良 高士廉 封伦 萧瑀 岑文本 马周 刘洎 上官仪 许敬宗 李义府 裴行俭 娄师德 张柬之 姚崇 宋璟 张说 张九龄 李林甫 杨国忠 陈希烈 崔圆 苗晋卿 杜鸿渐 第五琦 刘晏 杨炎 卢杞 裴延龄 李泌 陆贽 裴度 李吉甫 李德裕 牛僧孺 崔群 白敏中 郑覃 裴休 魏谟 杜悰 宋申锡 李绅 李商隐 杜牧 贺知章 王维 韩愈 柳宗元 白居易 刘禹锡 元稹 卢纶 钱起 李贺 骆宾王 卢照邻 王勃 杨炯 欧阳询 颜真卿 柳公权 张旭 薛稷 虞世南 李淳风 袁天罡 孙思邈 玄奘
隋唐|廉|直隶 益州 幽州|狄仁杰 徐有功 令狐德棻 张公谨 温彦博 温大雅 李大亮 刘仁轨 张巡 许远 苏安恒 陆羽
隋唐|武|凉州 雍州 并州 幽州 直隶|李靖 李勣 秦琼 尉迟敬德 程知节 柴绍 薛万彻 段志玄 李孝恭 李道宗 阿史那社尔 契苾何力 郭孝恪 苏定方 薛仁贵 黑齿常之 王孝杰 张仁愿 郭元振 王忠嗣 高仙芝 封常清 哥舒翰 李光弼 郭子仪 仆固怀恩 李嗣业 浑瑊 马燧 李晟 裴行立 韦皋 李愬 李光颜 乌重胤 田弘正 刘沔 石雄 高骈 张议潮 张承奉
五代|治|兖州 豫州 冀州 并州|冯道 范质 王溥 李谷 窦贞固 李崧 桑维翰 景延广 薛居正 王朴 赵普 魏仁浦 王峻 李昉 陶谷 韩熙载 徐铉 宋齐丘 徐知诰
五代|武|并州 冀州 兖州|李存勖 李嗣源 李存孝 李克用 周德威 王彦章 史弘肇 高行周 符彦卿 向训 侯益 慕容彦超 刘知远 石敬瑭 郭威 柴荣
两宋|治|豫州 兖州 冀州 直隶|王安石 司马光 范仲淹 欧阳修 韩琦 富弼 文彦博 庞籍 吕夷简 吕蒙正 吕端 寇准 丁谓 王旦 李沆 王曾 晏殊 宋祁 王禹偁 田况 包拯 蔡襄 苏洵 苏轼 苏辙 曾巩 曾布 章惇 蔡京 瞿汝文 郑獬 吕惠卿 赵抃 唐介 程颢 程颐 张载 周敦颐 邵雍 朱熹 张栻 陈亮 叶适 陆九渊
两宋|治|扬州 荆州 益州|李纲 宗泽 胡铨 赵鼎 张浚 赵汝愚 史浩 陈俊卿 洪适 陈康伯 虞允文 魏了翁 真德秀 乔行简 史弥远 丁大全 贾似道 江万里 陆秀夫 文天祥 谢枋得 王应麟 马端临 郑樵 吕祖谦 辛弃疾 陆游 杨万里 范成大 刘克庄 秦观 黄庭坚 米芾 沈括 苏颂 李诫 宋慈 林逋 朱松 冯京 李纲
两宋|武|冀州 雍州 并州 荆州|狄青 曹彬 潘美 高怀德 石守信 王审琦 韩令坤 张永德 杨业 杨延昭 杨文广 李继隆 折御卿 折克行 种世衡 种师道 种师中 郭逵 刘昌祚 王韶 姚兕 姚古 刘锜 韩世忠 岳飞 张俊 吴玠 吴璘 王德 杨沂中 王彦 曲端 牛皋 张宪 岳云 王贵 毕再遇 孟珙 余玠 杜杲 王坚 张珏 李庭芝 张世杰
元朝|治|冀州 幽州 并州 直隶|刘秉忠 耶律楚材 窦默 姚枢 许衡 王恂 郭守敬 杨果 赵孟頫 程钜夫 虞集 吴澄 张养浩 王恽 苏天爵 王磐 赵复 刘因 马祖常 揭傒斯 黄溍 柳贯 宋濂
元朝|武|幽州 并州 冀州|木华黎 速不台 哲别 史天泽 张弘范 郭侃 汪世显 汪德臣 郑鼎 刘整 伯颜 阿术 兀良合台
明朝|治|扬州 荆州 豫州 直隶|刘基 李善长 宋濂 王祎 方孝孺 解缙 杨士奇 杨荣 杨溥 蹇义 夏原吉 胡濙 王直 陈循 高谷 李贤 商辂 彭时 刘健 谢迁 李东阳 刘大夏 王恕 丘濬 马文升 杨一清 杨廷和 蒋冕 毛纪 费宏 夏言 严嵩 徐阶 高拱 张居正 申时行 王锡爵 沈一贯 叶向高 方从哲 刘一燝 韩爌 孙承宗 顾宪成 高攀龙 杨涟 左光斗 魏大中 周顺昌 黄道周 刘宗周 钱谦益 史可法 瞿式耜 李定国 海瑞 况钟 顾鼎臣 唐寅 文徵明 陈献章 王守仁 湛若水 吕坤 李贽 徐渭 徐光启 宋应星 潘季驯 李时珍 徐霞客 李之藻 毕懋康 范景文 黄宗羲 顾炎武 王夫之 方以智
明朝|武|雍州 凉州 幽州 冀州 扬州|徐达 常遇春 李文忠 沐英 邓愈 冯胜 傅友德 蓝玉 耿炳文 朱文正 胡大海 俞通海 廖永忠 丁德兴 花云 王弼 平安 盛庸 铁铉 张辅 朱能 陈懋 郑和 王骥 况埜 于谦 石亨 曹吉祥 杨洪 郭登 孙镗 马隆 王越 王骥 戚继光 俞大猷 谭纶 胡宗宪 刘显 刘綎 李成梁 李如松 麻贵 董一元 邓子龙 孙承宗 袁崇焕 满桂 赵率教 祖大寿 洪承畴 卢象升 孙传庭 曹文诏 曹变蛟 黄得功 左良玉 秦良玉 沐天波 郑成功 郑经 李定国 刘文秀 艾能奇 孙可望
清朝|治|直隶 豫州 扬州 荆州|范文程 洪承畴 宁完我 李光地 张英 张廷玉 鄂尔泰 田文镜 李卫 年羹尧 尹继善 刘统勋 刘墉 纪昀 彭元瑞 朱珪 董诰 曹振镛 阮元 林则徐 魏源 龚自珍 潘世恩 曹锟 桂良 文祥 倭仁 翁同龢 潘祖荫 李鸿藻 曾国藩 胡林翼 李鸿章 左宗棠 刘坤一 张之洞 沈葆桢 郭嵩焘 薛福成 丁日昌 徐继畬 冯桂芬 王韬 王闿运 俞樾 戴震 段玉裁 王念孙 王引之 钱大昕 袁枚 姚鼐 方苞 刘大櫆 高士奇 顾祖禹 黄宗炎
清朝|武|幽州 凉州 雍州 冀州 扬州|多尔衮 多铎 豪格 阿济格 鳌拜 济尔哈朗 图海 赵良栋 王进宝 岳钟琪 傅恒 福康安 阿桂 兆惠 舒赫德 明瑞 海兰察 富德 丰升额 策棱 海龄 庆祥 关天培 陈化成 邓廷桢 僧格林沁 塔齐布 罗泽南 鲍超 李续宾 杨岳斌 彭玉麟 刘铭传 丁汝昌 聂士成 冯子材 刘永福 邓世昌 林永升 萨镇冰
三国演义|武|荆州 益州 幽州 冀州|周仓 裴元绍 潘凤 邢道荣 程远志 邓茂 王植 孔秀 韩福 卞喜 秦琪
"""


COURT={
"皇帝":"刘秀","中书令":"张居正","中书侍郎":"王安石","中书舍人":"张九龄",
"侍中":"魏征","门下侍郎":"狄仁杰","给事中":"海瑞","尚书令":"房玄龄",
"尚书左仆射":"杜如晦","尚书右仆射":"诸葛亮","吏部尚书":"萧何","吏部侍郎":"崔群",
"户部尚书":"桑弘羊","户部侍郎":"刘晏","礼部尚书":"欧阳修","礼部侍郎":"韩愈",
"兵部尚书":"郭子仪","兵部侍郎":"李靖","刑部尚书":"包拯","刑部侍郎":"宋慈",
"工部尚书":"李冰","工部侍郎":"郑国",
}
PROVINCE={
"直隶":"刘秉忠 裴度 卫青 汲黯","豫州":"荀彧 郭嘉 许褚 许劭",
"兖州":"曹操 程昱 夏侯惇 陈宫","雍州":"马援 皇甫规 皇甫嵩 苏则",
"凉州":"张轨 盖勋 班超 段会宗","冀州":"袁绍 沮授 张郃 田丰",
"青州":"孔融 王修 太史慈 邴原","徐州":"陶谦 陈登 曹豹 糜竺",
"并州":"王浑 王允 吕布 孙资","幽州":"刘虞 简雍 公孙瓒 卢植",
"荆州":"刘表 蒯良 黄忠 伊籍","扬州":"孙权 张昭 吕蒙 顾雍",
"益州":"刘备 法正 赵云 蒋琬",
}
POSTS={"萧关":"霍去病","大散关":"吴玠","武关":"白起","潼关":"王翦","剑门关":"姜维",
"井陉关":"李牧","雁门关":"杨业","玉门关":"窦固","夔门":"甘宁","榆关":"戚继光",
"城陵矶渡":"鲁肃","采石渡":"虞允文","风陵渡":"徐晃","白马津":"关羽","瓜洲渡":"韩世忠","沙市渡":"周瑜","蒲津渡":"韩信","孟津渡":"岳飞"}
DIMS=("军事","行政","野心","廉洁","悟性","外交")
PROFILE={"治":"治事型","谋":"谋略型","廉":"直谏监察型","文":"文教型","武":"军略型"}
BASE={"治":[39,76,55,67,71,68],"谋":[58,74,65,63,85,79],"廉":[34,71,37,88,69,58],"文":[22,60,42,72,84,70],"武":[78,47,62,61,65,51]}
SPECIAL={"皇甫规":("东汉","武","雍州"),"王允":("东汉","谋","并州"),"司马炎":("魏晋","治","并州"),
"王浑":("魏晋","武","并州"),"范晔":("南北朝","文","扬州"),"宋濂":("明朝","文","扬州"),
"李昉":("两宋","治","豫州"),"赵普":("两宋","治","豫州"),"陈平":("秦汉","谋","直隶"),
"周昌":("秦汉","廉","直隶"),"卢植":("东汉","治","幽州"),"张奂":("东汉","武","凉州"),
"贾充":("魏晋","治","并州"),"王祥":("魏晋","廉","冀州"),"陈寿":("魏晋","文","益州"),
"关索":("三国演义","武","荆州 益州"),"祝融":("三国演义","武","益州"),"鄂焕":("三国演义","武","益州"),
"韩德":("三国演义","武","雍州"),"周善":("三国演义","武","荆州"),"张苞":("三国演义","武","益州"),
}
# Dubious, late-Republic or non-personal aliases excluded rather than guessing.
EXCLUDE=set("曹锟 胡恺 瞿汝文 王诫 鬼谷子 伍奢 伏俊 万脩 酈道元 颜之推".split())
EXCLUDE.update(("张承奉","胡潜")) # references to era/source not settled for the shortlist
OVERRIDE={
"刘秀":[93,94,83,81,91,90],"张居正":[32,96,83,61,94,88],"王安石":[36,95,76,87,95,69],
"诸葛亮":[93,99,68,97,99,95],"萧何":[32,99,51,92,94,92],"李靖":[99,78,51,86,95,74],
"郭子仪":[96,85,44,90,89,94],"海瑞":[24,83,34,100,77,53],"包拯":[30,91,42,99,85,70],
"桑弘羊":[36,95,71,66,91,76],"狄仁杰":[49,94,44,94,91,88],"魏征":[49,94,45,95,94,80],
"房玄龄":[45,97,45,88,97,94],"杜如晦":[60,95,48,90,97,87],"曹操":[96,95,98,52,95,94],
"刘备":[80,85,92,83,83,99],"孙权":[79,90,90,67,89,92],"袁绍":[72,70,93,56,65,82],
"吕布":[100,36,88,40,53,43],"赵云":[97,68,35,95,84,72],"关羽":[98,65,58,88,76,60],
"韩信":[99,78,85,78,99,75],"岳飞":[98,81,25,98,92,61],"周瑜":[98,92,72,83,98,94],
"张昭":[42,92,45,93,84,88],"鲁肃":[82,91,42,94,92,97],"董卓":[91,50,99,14,59,51],
"严嵩":[25,77,94,7,85,87],"蔡京":[24,79,93,12,83,94],"秦桧":[25,83,90,13,82,89],
"黄皓":[11,35,85,9,48,70],"贾似道":[30,61,90,22,70,75],"李林甫":[27,79,92,18,85,96],
"杨国忠":[29,37,89,11,52,77],
}
def stable(text):return int.from_bytes(hashlib.sha256(text.encode()).digest()[:8],"big")
def catalog():
    m={}
    for line in CATALOG.strip().splitlines():
        era,kind,places,names=line.split("|")
        for name in names.split():
            if name not in EXCLUDE:m.setdefault(name,(era,kind,places))
    for name,info in SPECIAL.items():m[name]=info
    return m

def build():
    people=json.loads((ROOT/'data/people.json').read_text(encoding='utf-8-sig'))
    seats=json.loads((ROOT/'data/appointments.json').read_text(encoding='utf-8-sig'))
    c=catalog();selected={};used=set();old={x["id"]:x for x in people}
    def choose(seat,name,area):
        assert name in c,(name,"absent")
        assert name not in used,(name,"duplicate")
        pid=seat["actor"]
        assert pid not in selected,pid
        era,kind,places=c[name]
        # Different role/era strength patterns; scores are openly fictional.
        vals=OVERRIDE.get(name)
        if vals is None:
            spread=18 if kind in ("治","武") else 13
            vals=[min(99,max(12,v+stable(name+dim)% (2*spread+1)-spread)) for v,dim in zip(BASE[kind],DIMS)]
        profile=PROFILE[kind]
        selected[pid]={"name":name,"era":era,"identity":"演义人物" if era=="三国演义" else "历史人物",
            "home":area,"kind":"武" if kind=="武" else "文","profile":profile,
            "affinity":places,"reference":SOURCES[era],
            "sourceNote":"时代及人物名称以相应史籍或演义为参照；此处官职、年龄、籍贯归属、六维及关系均为架空玩法设定。",
            "stats":dict(zip(DIMS,vals))}
        used.add(name)
    for s in seats["court"]:choose(s,COURT[s["office"]],"直隶")
    for prov,p in seats["provinces"].items():
        for role,name in zip(("州牧","州别驾","都督","刺史"),PROVINCE[prov].split()):choose(p[role],name,prov)
    for key,s in seats["posts"].items():choose(s,POSTS[key],"直隶")
    def best(s,area,military=False):
        # Use the posting-affinity pool and archetype appropriate to assignment,
        # then favor source diversity. Stable hash makes repeat builds identical.
        counts=Counter(x["era"] for x in selected.values())
        role=s.get("office","候任")
        options=[]
        for n,(era,k,places) in c.items():
            if n in used or military!=(k=="武"):continue
            preferred=area in places.split()
            roleBonus=14 if k==("治" if role=="太守" else "廉" if role=="刺史" else "文" if role=="郡丞" else "谋") else 0
            # Preserve broad spread of real dynasties and famous names, but
            # region and type outweigh the pseudo-random tie break.
            score=34*preferred+roleBonus-min(20,counts[era]//4)+stable(s["actor"]+n)%19
            if era=="三国演义":score-=2
            options.append((score,n))
        if not options:raise ValueError(f"role pool exhausted: {s}")
        choose(s,max(options)[1],area)
    # Local posts first, then candidates. No repeated identity across categories.
    for key,s in seats["commanderies"].items():
        area=key.split("/")[0];best(s,area)
        best(seats["staff"][key]["郡丞"],area)
        best(seats["staff"][key]["都尉"],area,True)
    for pid in seats["unassigned"]:
        best({"actor":pid,"office":"候任"},old[pid]["home"])
    assert set(selected)==set(old),(set(old)-set(selected),set(selected)-set(old))
    return dict(sorted(selected.items()))


PERSONAL={
"刘秀":"东汉开国君主；本局突出统军、用人与中兴治理。","张居正":"明代重臣；本局偏重变法、考成与财政治理。",
"王安石":"北宋变法人物；本局偏重行政组织与制度改革。","张九龄":"唐代名臣、文士；本局偏重谋政、文教与外交。",
"魏征":"唐代谏臣；本局突出廉洁与直谏。","狄仁杰":"唐代名臣；本局偏重审政和行政。",
"海瑞":"明代直臣；本局突出廉洁监察。","房玄龄":"唐代开国宰辅；本局重在朝廷统筹。",
"杜如晦":"唐代开国宰辅；本局突出谋断和行政组织。","诸葛亮":"蜀汉丞相；本局兼备高行政与军略。",
"萧何":"汉初名相；本局专长用人、内政与制度。","崔群":"唐代宰相；本局偏重铨选与协调。",
"桑弘羊":"西汉财政人物；本局突出田赋、国库与行政。","刘晏":"唐代财政名臣；本局突出财赋管理。",
"欧阳修":"北宋文臣、文坛领袖；本局偏重文教与协调。","韩愈":"唐代文臣；本局突出文教与悟性。",
"郭子仪":"唐代名将；本局突出军事、稳定与协调。","李靖":"唐代名将；本局突出军略与操练。",
"包拯":"北宋名臣；本局突出司法廉洁。","宋慈":"南宋司法人物；本局着重审断与廉洁。",
"李冰":"秦代治水人物；本局偏重工程治理。","郑国":"战国末水利人物；本局偏重营造与水利。",
"刘秉忠":"元初谋臣；本局突出制度营建。","荀彧":"汉末曹氏集团谋臣；本局突出内政用人。",
"曹操":"汉末政治军事人物；本局兼具高军略、高行政与强野心。","马援":"东汉名将；本局偏重边郡军政。",
"张轨":"西晋凉州人物；本局突出西疆治理。","袁绍":"汉末河北势力首领；本局突出人望与野心。",
"孔融":"汉末名士；本局偏重文教与持节。","陶谦":"汉末徐州人物；本局偏重地方治理。",
"王浑":"魏晋将领；本局偏重军政。","刘虞":"汉末幽州人物；本局偏重边疆治理。",
"刘表":"汉末荆州人物；本局突出地方政治与人事。","孙权":"三国吴主；本局突出统筹江东与用人。",
"刘备":"蜀汉立国人物；本局突出人际协调、军政和政治野心。",
"吕布":"汉末名将；本局军略很强、政治稳定性较低。","赵云":"蜀汉名将；本局军事与纪律突出。",
"关羽":"汉末三国名将；本局重视军略与武职。","张郃":"汉末三国名将；本局偏重统军。",
"张昭":"东吴重臣；本局偏重内政和调和。","陈宫":"汉末谋臣；本局突出谋略。",
"夏侯惇":"汉末曹氏将领；本局偏重军事与部队管理。","田丰":"汉末谋臣；本局突出谋略与直言。",
"沮授":"汉末谋臣；本局突出统筹和外交。","郭嘉":"汉末谋士；本局突出悟性与谋略。",
"段会宗":"西汉西域人物；本局兼顾边疆政务和外交。","班超":"东汉西域名将；本局偏重边疆军政。",
"卫青":"西汉名将；本局突出统军。","太史慈":"汉末名将；本局突出军略。",
"蒋琬":"蜀汉重臣；本局突出治政。","法正":"蜀汉谋臣；本局突出谋略。",
"吕蒙":"东吴名将；本局兼具军略与好学成长。","顾雍":"东吴重臣；本局突出行政。",
"韩信":"西汉开国名将；本局突出军略和战场理解。","岳飞":"南宋名将；本局突出军事与纪律管理。",
"霍去病":"西汉名将；本局突出军略。","杨业":"北宋名将；本局突出边地军事。",
"周瑜":"东吴名将；本局兼备军事与外交。","虞允文":"南宋名臣；本局突出军政协调。",
"韩世忠":"南宋名将；本局突出军事。","鲁肃":"三国东吴谋臣；本局突出外交和军政。"
}
_ENGINE=r"""
(function(global,HISTORICAL){
'use strict';
const KEYS=['军事','行政','野心','廉洁','悟性','外交'];
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const num=(n,d=50)=>Number.isFinite(+n)?+n:d;
const integer=(n,d=50)=>Math.round(clamp(num(n,d)));
// Ability points may grow beyond 100; only the legacy bounded indices use integer().
const ability=(n,d=50)=>Math.round(Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,num(n,d))));
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function stats(p){
 const q=p?.stats,d=p?.dims||{},adm=num(p?.admin,50);
 if(q&&KEYS.every(k=>Number.isFinite(+q[k])))return Object.fromEntries(KEYS.map(k=>[k,ability(q[k])]));
 return {
  军事:integer(.45*num(d.意志,adm)+.30*num(d.洞察,adm)+.25*num(d.思辨,adm)),
  行政:integer(adm),野心:integer(30+hash((p?.id||'旧档')+'野心')%56),
  廉洁:integer(35+hash((p?.id||'旧档')+'廉洁')%56),悟性:integer(num(d.悟性,adm)),
  外交:integer(.6*num(d.洞察,adm)+.4*num(d.思辨,adm))
 };
}
function effectiveStats(p,mods){
 const s=stats(p),m=mods??(p&&global.TRAITS_V018?global.TRAITS_V018.modifiers(p):{});
 return {...s,行政:ability(s.行政+(m.administration||0)),军事:ability(s.军事+(m.military||0)),外交:ability(s.外交+(m.diplomacy||0)),廉洁:ability(s.廉洁+(m.integrity||0))};
}
function normalize(p){
 if(!p)return p;const s=p.stats=stats(p),old=p.dims||{};
 p.admin=s.行政;
 const progress=p.learningProgress;
 p.learningProgress=Object.fromEntries(KEYS.map(k=>[k,Math.max(0,Math.min(.999999,num(progress?.[k],0)))]));
 // Legacy engine aliases, not displayed as independent abilities.
 p.dims={悟性:s.悟性,记忆:s.悟性,思辨:s.军事,洞察:s.廉洁,意志:s.军事,体质:integer(old.体质,60)};
 return p;
}
function migratePerson(p,{preserveIdentity=true}={}){
 if(!p)return p;const h=HISTORICAL[p.id];
 if(!preserveIdentity&&h){
  const copy=JSON.parse(JSON.stringify(h)); Object.assign(p,copy);
  if(p.office==='皇帝')p.kind='宗室';
  p.sex=['秦良玉','祝融'].includes(p.name)?'女':'男';
 }else{
  p.era=p.era||'旧档人物';p.identity=p.identity||'旧档人物';p.profile=p.profile||'保留旧档身份，属性按新六维兼容迁移。';
  p.sourceNote=p.sourceNote||'旧档人物，保留原身份和架空归属。';
 }
 return normalize(p);
}
const array=data=>Array.isArray(data.people)?data.people:Object.values(data.people||{});
function apply(data,{preserveIdentity=false}={}){
 for(const p of array(data))migratePerson(p,{preserveIdentity});
 const by=Object.fromEntries(array(data).map(p=>[p.id,p])),A=data.appointments||{};
 function visit(x){if(!x||typeof x!=='object')return;
  if(typeof x.actor==='string'&&by[x.actor]){x.name=by[x.actor].name;x.admin=by[x.actor].admin;}
  for(const k of Object.keys(x))if(x[k]&&typeof x[k]==='object')visit(x[k]);
 }
 visit(A);
 if(!preserveIdentity&&data.world){
  const emperor=A.court?.find(x=>x.office==='皇帝');
  if(emperor&&by[emperor.actor])data.world.imperial_surname=by[emperor.actor].name.slice(0,1);
 }
 return data;
}
function learn(p,stat,amount){
 if(!p||!KEYS.includes(stat)||!Number.isFinite(amount)||amount<=0)return false;
 normalize(p);const s=p.stats,old=s[stat];
 const accumulated=p.learningProgress[stat]+amount*(.5+s.悟性/100);
 const gain=Math.floor(accumulated+1e-9);
 s[stat]=ability(old+gain,old);
 p.learningProgress[stat]=Math.max(0,Math.round((accumulated-gain)*1e6)/1e6);
 normalize(p);return s[stat]-old;
}
function makeRelationships(data){
 let favors={},loyalties={},courtLoyalties={};
 // Keep references to actual mutable character objects. Rebuild if a load
 // replaces the roster (and explicitly refresh on relation load below).
 let indexSource,indexSize=-1,index={};
 function refresh(){
  const source=data.people||[],size=Array.isArray(source)?source.length:Object.keys(source).length;
  if(source!==indexSource||size!==indexSize){
   index=Object.fromEntries(Object.entries(source).filter(([,p])=>p?.id).map(([k,p])=>[p.id,k]));indexSource=source;indexSize=size;
  }
  return index;
 }
 function person(id){
  const source=data.people||[];
  if(!Array.isArray(source)&&source[id]?.id===id)return source[id];
  const key=refresh()[id],p=source[key];if(p?.id===id)return p;
  // Same-length roster replacement or reorder: validate the live slot before
  // returning a person; rebuild only when the requested identity moved.
  if(key!==undefined||Object.values(source).some(x=>x?.id===id)){indexSource=null;return source[refresh()[id]];}
  return undefined;
 }
 const trait=p=>p&&global.TRAITS_V018?global.TRAITS_V018.modifiers(p):{};
 const effective=p=>effectiveStats(p,trait(p));
 const known=id=>typeof id==='string'&&!!person(id);
 const getA=()=>data.appointments||{};
 const courtId=office=>getA().court?.find(s=>s.office===office)?.actor||null;
 const governor=p=>getA().provinces?.[p]?.州牧?.actor||null;
 const magistrate=k=>getA().commanderies?.[k]?.actor||null;
 const emperor=()=>courtId('皇帝');
 const realm=a=>typeof data.realm==='function'?(data.realm(a)||'帝国'):'帝国';
 const parent=a=>typeof data.parent==='function'?data.parent(a):(a?.includes('/')?a.split('/')[0]:'帝国');
 function superiorOf(id){
  const p=person(id);if(!p||!p.office)return null;
  const A=getA(),office=p.office,area=p.area;
  if(id===emperor())return null;
  if(A.court?.some(x=>x.actor===id)){
   if(['中书侍郎','中书舍人'].includes(office))return courtId('中书令');
   if(['门下侍郎','给事中'].includes(office))return courtId('侍中');
   if(['尚书左仆射','尚书右仆射'].includes(office))return courtId('尚书令');
   if(office.endsWith('侍郎'))return courtId(office.replace('侍郎','尚书'))||emperor();
   if(office.endsWith('尚书'))return courtId('尚书令')||emperor();
   return emperor();
  }
  if(A.provinces?.[area]){
   if(office==='州牧')return realm(area)===area?null:emperor();
   if(office==='刺史'&&realm(area)==='帝国')return emperor();
   return governor(area);
  }
  if(A.commanderies?.[area]){
   if(office!=='太守')return magistrate(area);
   if(realm(area)===area)return null;
   let up=parent(area);
   return up&&A.provinces?.[up]?governor(up):(up==='帝国'?emperor():governor(area.split('/')[0]));
  }
  if(A.posts?.[area])return courtId('兵部尚书')||emperor();
  return null;
 }
 const key=(a,b)=>a+'>'+b;
 const hashPair=(a,b,typ)=>hash(a+'>'+b+'|'+typ);
 function valid(a,b){return known(a)&&known(b)&&a!==b;}
 function defaultFavor(a,b){
  if(a===b)return 100;const p=typeof a==='string'?person(a):null,q=typeof b==='string'?person(b):null;if(!p||!q)return 50;
  return pairFavor(a,b,p,q,effective(p),effective(q));
 }
 function pairFavor(a,b,p,q,ps,qs){return integer(48+(p.home===q.home?9:0)+(p.era===q.era?5:0)
          +(qs.外交-50)*.22+(ps.外交-50)*.10-Math.abs(ps.野心-qs.野心)*.10+hashPair(a,b,'favor')%29-14);
 }
 function defaultLoyalty(a,b){
  if(a===b)return 100;const p=typeof a==='string'?person(a):null,q=typeof b==='string'?person(b):null;if(!p||!q)return 50;
  const s=effective(p);
  // Ambition reduces baseline allegiance. Superior and court are distinct edges.
  return integer(81-.38*s.野心+.13*s.廉洁+(pairFavor(a,b,p,q,s,effective(q))-50)*.15+hashPair(a,b,'loyalty')%21-10+(trait(p).loyalty||0));
 }
 const favor=(a,b)=>favors[key(a,b)]??defaultFavor(a,b);
 const loyalty=(a,b)=>loyalties[key(a,b)]??defaultLoyalty(a,b);
 function adjust(which,a,b,delta){
  if(!valid(a,b)||!Number.isFinite(delta))return false;const o=which==='favor'?favors:loyalties;
  return o[key(a,b)]=integer((which==='favor'?favor:loyalty)(a,b)+delta);
 }
 function defaultCourtLoyalty(id){
  if(!known(id))return null;
  if(id===emperor())return 100;
  const p=person(id),s=effective(p);return integer(81-.38*s.野心+.15*s.廉洁+hash(id+'|朝廷制度')%21-10+(trait(p).loyalty||0));
 }
 function courtLoyalty(id){return courtLoyalties[id]??defaultCourtLoyalty(id);}
 function adjustCourtLoyalty(id,delta){
  if(!known(id)||!Number.isFinite(delta))return false;
  return courtLoyalties[id]=integer(courtLoyalty(id)+delta);
 }
 function superiorLoyalty(id){const s=superiorOf(id);return s?loyalty(id,s):null;}
 function appointmentScore(candidate,nominee,role){
  const p=person(candidate);if(!p)return 0;const s=effective(p);
  let ability=['都督','护州中郎将','都尉','关将','渡将','兵部尚书','兵部侍郎'].includes(role)?s.军事
                    :['刺史','给事中','刑部尚书','刑部侍郎'].includes(role)?(.55*s.行政+.45*s.廉洁)
                    :(.75*s.行政+.15*s.外交+.10*s.悟性);
  const assessor=person(nominee),model=global.TRAITS_V018;
  if(assessor&&model?.has(assessor,'忠信'))return Math.round(.77*ability+.08*favor(nominee,candidate)+.15*loyalty(candidate,nominee));
  if(assessor&&model?.has(assessor,'徇私'))return Math.round(.30*ability+.55*favor(nominee,candidate)+.15*loyalty(candidate,nominee));
  return Math.round(.55*ability+.25*favor(nominee,candidate)+.20*loyalty(candidate,nominee));
 }
 const rankCandidates=(ids,nominee,role)=>[...ids].map(id=>({id,score:appointmentScore(id,nominee,role)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).map(x=>x.id);
 function onAppointment(candidate,nominee){
  if(!valid(candidate,nominee))return false;adjust('favor',candidate,nominee,8);adjust('favor',nominee,candidate,4);adjust('loyalty',candidate,nominee,8);
  return true;
 }
 function save(){return {version:2,favors:{...favors},loyalties:{...loyalties},courtLoyalties:{...courtLoyalties}};}
 function load(s={}){
  indexSource=null;refresh();
  favors={};loyalties={};courtLoyalties={};
  for(const [which,o] of [['favor',s?.favors],['loyalty',s?.loyalties]]){
   if(!o||typeof o!=='object'||Array.isArray(o))continue;
   for(const [k,v] of Object.entries(o)){
    const [a,b,...rest]=k.split('>');if(!rest.length&&valid(a,b)&&Number.isFinite(v)&&(v>=0&&v<=100))
     (which==='favor'?favors:loyalties)[k]=integer(v);
   }
  }
  if(s?.courtLoyalties&&typeof s.courtLoyalties==='object'&&!Array.isArray(s.courtLoyalties)){
   for(const [id,v] of Object.entries(s.courtLoyalties))if(known(id)&&Number.isFinite(v)&&v>=0&&v<=100)courtLoyalties[id]=integer(v);
  }else if(s?.version===1){
   // Older V0.4 pre-release saves interpreted loyalty to the emperor as
   // institutional loyalty; preserve its explicit edits while separating
   // the two edges going forward.
   const e=emperor();
   for(const id of Object.keys(refresh()))if(loyalties[key(id,e)]!==undefined)courtLoyalties[id]=loyalties[key(id,e)];
  }
  return true;
 }
 return {favor,loyalty,adjustFavor:(a,b,d)=>adjust('favor',a,b,d),adjustLoyalty:(a,b,d)=>adjust('loyalty',a,b,d),
  superiorOf,courtLoyalty,adjustCourtLoyalty,superiorLoyalty,appointmentScore,rankCandidates,onAppointment,save,load,snapshot:save,reset:()=>load({})};
}
const api={HISTORICAL,KEYS,apply,stats,effectiveStats,normalize,migratePerson,learn,makeRelationships};
global.PEOPLE_V04=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis,
__HISTORICAL__);
"""
# Wrap builder, so personalized profiles remain reproducible.
_build_base=build
def build():
    result=_build_base()
    for p in result.values():
        if p["name"] in PERSONAL:p["profile"]=PERSONAL[p["name"]]
        if p["name"] in {"章邯","蒙恬","李信","王贲","蒙骜","王翦"}:
            p["era"]="秦汉";p["reference"]=SOURCES["先秦"]
        if p["name"] in {"韩擒虎","王通"}:
            p["era"]="隋唐";p["reference"]=SOURCES["隋唐"]
        if p["era"]=="南北朝" and p["name"] in {"苏绰","邢邵","高允","李冲","崔浩","崔亮","魏收","温子升","达奚武","王褒","裴果","贾思勰","韦孝宽","元晖","崔光","高敖曹","高长恭"}:
            p["reference"]="https://zh.wikisource.org/wiki/北史"
    return result

def main():
    result=build()
    body=json.dumps(result,ensure_ascii=False,separators=(",",":"))
    (ROOT/'data/historical-people-v04.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
    (ROOT/'ui/people-v04.js').write_text("/* V0.4 historical cast and directed relationships. Generated by tools/build_people_v04.py. */\n"+_ENGINE.replace('__HISTORICAL__',body),encoding='utf-8')
    print("V0.4 roster:",len(result),Counter(q["identity"] for q in result.values()),Counter(q["era"] for q in result.values()))

if __name__=="__main__":main()
