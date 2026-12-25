"""简化版核心规则：六维属性、行政能力、寿命与官制目录。

口径：
- 六维取自原《庙堂与江湖》十项禀赋，保留与行政、体魄直接相关的六项。
- 行政能力由前五维加权合成，体质单独决定寿命基线，二者不混算。
- 官制只保留中央三省六部、州（州牧及属官）、郡（郡守及属官），无县乡层级。
"""

SIX_DIMS = ("悟性", "记忆", "思辨", "洞察", "意志", "体质")

ADMIN_WEIGHTS = {
    "悟性": 0.20,
    "记忆": 0.15,
    "思辨": 0.25,
    "洞察": 0.20,
    "意志": 0.20,
}

BASE_LIFESPAN = 72.0
CONSTITUTION_MID = 50
CONSTITUTION_GAIN = 0.25
CONSTITUTION_LOSS = 0.30


def admin_ability(dims):
    """前五维加权合成行政能力，取值 0-100（四舍五入）。"""
    missing = set(ADMIN_WEIGHTS) - set(dims)
    if missing:
        raise ValueError(f"缺少属性维度：{sorted(missing)}")
    return round(sum(dims[name] * weight for name, weight in ADMIN_WEIGHTS.items()))


def life_expectancy(dims):
    """由体质推预期寿命（岁）：体质 50 为 72 岁，每点高低分别增减 0.25 / 0.30 岁。"""
    if "体质" not in dims:
        raise ValueError("缺少属性维度：体质")
    constitution = dims["体质"]
    delta = constitution - CONSTITUTION_MID
    adjust = delta * (CONSTITUTION_GAIN if delta >= 0 else CONSTITUTION_LOSS)
    return round(BASE_LIFESPAN + adjust, 1)


def remaining_years(dims, age):
    """余寿估计，取 0 与预期寿命减当前年龄之间的较大值。"""
    return max(0.0, round(life_expectancy(dims) - age, 1))


COURT_OFFICES = (
    ("朝廷/皇帝", "皇帝", "朝廷", "正一品", "裁定国政|任免百官"),
    ("中书省/中书令", "中书令", "中书省", "正三品", "主持国政|统领制诏"),
    ("中书省/中书侍郎", "中书侍郎", "中书省", "正五品", "主持省务|拟定国策"),
    ("中书省/中书舍人", "中书舍人", "中书省", "正九品", "起草诏书|处理政文"),
    ("门下省/侍中", "侍中", "门下省", "正三品", "审议政令|封驳诏令"),
    ("门下省/门下侍郎", "门下侍郎", "门下省", "正五品", "复核诏令"),
    ("门下省/给事中", "给事中", "门下省", "正九品", "审查任命|封驳诏令"),
    ("尚书省/尚书令", "尚书令", "尚书省", "正三品", "统辖六部|督行政令"),
    ("尚书省/尚书左仆射", "尚书左仆射", "尚书省", "正四品", "协调六部"),
    ("尚书省/尚书右仆射", "尚书右仆射", "尚书省", "正四品", "协调六部"),
    ("吏部/吏部尚书", "吏部尚书", "吏部", "正五品", "主持文官铨选"),
    ("吏部/吏部侍郎", "吏部侍郎", "吏部", "正六品", "协理文官铨选"),
    ("户部/户部尚书", "户部尚书", "户部", "正五品", "主持户籍与版籍"),
    ("户部/户部侍郎", "户部侍郎", "户部", "正六品", "协理户籍与版籍"),
    ("礼部/礼部尚书", "礼部尚书", "礼部", "正五品", "主持礼制教化"),
    ("礼部/礼部侍郎", "礼部侍郎", "礼部", "正六品", "协理礼制教化"),
    ("兵部/兵部尚书", "兵部尚书", "兵部", "正五品", "主持武官籍册"),
    ("兵部/兵部侍郎", "兵部侍郎", "兵部", "正六品", "协理武官籍册"),
    ("刑部/刑部尚书", "刑部尚书", "刑部", "正五品", "主持刑名狱政"),
    ("刑部/刑部侍郎", "刑部侍郎", "刑部", "正六品", "协理刑名狱政"),
    ("工部/工部尚书", "工部尚书", "工部", "正五品", "主持营造水土"),
    ("工部/工部侍郎", "工部侍郎", "工部", "正六品", "协理营造水土"),
)

PROVINCE_OFFICES = (
    ("州牧", "正五品", "治理州政|考察郡守|举荐官员"),
    ("州长史", "正七品", "州府行政"),
    ("州司马", "正八品", "统领州兵|守备州境"),
    ("州录事参军", "正九品", "复核粮册"),
    ("州监察使", "正六品", "监察州郡官员|稽核钱粮"),
)

COMMANDERY_OFFICES = (
    ("郡守", "正七品", "治理郡政|督核郡籍"),
    ("郡尉", "从七品", "统领郡兵|郡城守备"),
    ("郡丞", "正九品", "民政|钱粮征收"),
)


def office_catalog():
    """返回完整官制目录（含州郡属官与关桥渡口）。"""
    result = []
    for office_id, name, org, grade, rights in COURT_OFFICES:
        result.append(dict(id=office_id, name=name, org=org, level="中央",
                           grade=grade, rights=rights.split("|"), primary=True))
    for name, grade, rights in PROVINCE_OFFICES:
        result.append(dict(id=f"州/{name}", name=name, org="州府", level="州",
                           grade=grade, rights=rights.split("|"),
                           primary=(name == "州牧")))
    for name, grade, rights in COMMANDERY_OFFICES:
        result.append(dict(id=f"郡/{name}", name=name, org="郡府", level="郡",
                           grade=grade, rights=rights.split("|"),
                           primary=(name == "郡守")))
    for name in ('关将','桥尉','渡将'):
        result.append(dict(id='要津/'+name,name=name,org='守备',level='要津',grade='从九品' if name=='桥尉' else '从八品',
                           rights=['守备驻地','管制通行'],primary=True))
    return result
