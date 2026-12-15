# 素材与许可

## LP 播放器新增曲目

- 《Syn Fonia II》《Japan for Sale, Vol. 2》《A》《Made in Xanadu》的封面和对应曲目的试听地址取自 Apple Music 目录。《EVIL CAR》沿用《3×3×3》的发行封面。
- 天格思《That and This》的封面与曲目链接来自网易云音乐发行目录。曲目在网易云音乐播放，项目仓库未收录音频文件。

## R12 秋色、唱片封面和动物交互

- 秋日树冠调色参考用户照片 IMG_7005，参考照未纳入网站素材。树木沿用原有纹理和模型。
- 《世界が見たい》《3×3×3》《Masana Temples》《LONG SEASON》的对应发行封面取自 Apple Music 目录，按站内唱片条目使用，分别存为 `assets/records/sekai.jpg`、`doll.jpg`、`nazo.jpg`、`long-season.jpg`。目录入口见 `record-content.js`。
- 《夏夜游记》的曲目名及发表封面来自 SummerWhisper 夏语的 StreetVoice 曲目页（https://streetvoice.com/SummerWhisper/songs/699881/），封面存为 `assets/records/summer.jpg`。
- WarmTooltip 由用户提供的 React Bits 代码适配。版权和许可见 `REACT-BITS-LICENSE.md`，动作图标沿用项目的 Hugeicons 依赖。

## 秋日与入口更新（2026-12-10，r10）

秋日继续使用原有 CC0 天空、草地和树木素材，没有新增外部图片下载。实时材质按原贴图明暗转为金黄色，保留地表与树叶细节；暖阳与水面反光保持同向。飘叶和地面落叶为本项目生成的曲面几何，非照片、视频或平面背景。秋日内部配置键保持 sunny，避免破坏已有天气和窗景切换。

工卡保留原透明人像，没有重绘、拉伸或修改人物身份；仅调整显示尺寸、交互与光泽。React Bits 原有许可及来源记录继续适用，未新增依赖。

## 灯光、天气与互动更新（2026-12-10，r5）

- 新增 **Snow 02**，作者 Rob Tuytel，Poly Haven CC0。下载 1K Diffuse / OpenGL Normal，作为 `assets/nature/snow-powder.jpg` 与 `snow-powder-normal.jpg`。来源：`https://polyhaven.com/a/snow_02`；素材 API：`https://api.polyhaven.com/files/snow_02`。实际用于三维雪地，未把素材展示球或网页截图当作背景。
- 晴日天空替换为 **Qwantani (Pure Sky)**，原摄影 Greg Zaal，天空编辑 Jarod Guest，Poly Haven CC0，2K HDR，保存为 `assets/nature/sunny.hdr`。来源：`https://polyhaven.com/a/qwantani_puresky`。原晴日 HDR 已备份。太阳亮点方向重新测量；日轮/光晕、方向光和水面高光保持同向。
- 雪花、湖面限定雾、树蛙飞虫/舌头动作由本项目实时生成，不是下载的视频覆盖层。四种天气仍能环绕查看。
- 电脑屏幕来自用户本轮提供的 Tokyo Lifestyle 页面截图。仅裁切网页区域、去除浏览器私密界面，作为屏幕贴图。页面及商标/商品图版权仍归各自权利人；不宣称其为 UNDES 作品，不将其加入摄影作品集。正式公开发布前请确认有权使用。
- 唱机音频为 Apple Music / iTunes 提供的 Fishmans《LONG SEASON》1996 录音试听流。曲目 ID `1416925644`，专辑 ID `1416925635`，日本目录查询：`https://itunes.apple.com/lookup?id=1416925644&country=jp`，完整曲目入口：`https://music.apple.com/jp/album/long-season/1416925635?i=1416925644`。只在用户点击后直接联网播放官方试听，不下载、不打包、不缓存或自行托管商业录音。明确标注为片段；完整版取决于平台权限。此前的原创合成音实现已移除。

下列内容为此前版本的来源记录；涉及晴日天空与音频的旧说明，以本节为准。

## 材质与光照精修（2026-12-09）

本轮复用下列已记录许可的材质、HDR、模型，没有新增外部下载。书柜复用 `wood-light.jpg` 的木纹；毡布、皮革与金属增加程序微表面和粗糙度变化。室内使用已确认布局重新离线渲染，外景仍是实际实时三维，不是新生成的一张风景图。IMG_2 仅用于色彩、材质和光照方向参考。

天空背景保留原 HDR 像素，环境照明使用限幅太阳亮点的独立副本；方向光承担太阳直射与阴影。`src/lighting.js` 中记录原天空亮部方向，四种天气由同一方向驱动太阳光、天空朝向与湖面高光。黄昏天空整体做了适度的仰角调整。

## 本轮外景

以下素材来自 Poly Haven，许可 CC0：`https://polyhaven.com/license`。

- `kloofendal_misty_morning_puresky`：清晨 HDRI，2K。
- `belfast_sunset_puresky`：黄昏 HDRI，2K。
- `kloofendal_48d_partly_cloudy_puresky`：晴日 HDRI，2K。
- `kloofendal_overcast_puresky`：落雪场景的阴天天空，2K。
- `leafy_grass`：地面颜色与法线；`meadow-green.jpg` 为其色调调整版本。
- `grass_bermuda_01`：低面数草簇模型；`grass-cutout.png` 根据颜色纹理的黑色背景生成透明边缘。
- `fir_sapling`：三种树模型。近景模型经过简化；`tree-0.png` 至 `tree-2.png` 是从原模型单独渲染的透明远景素材，供植被细节层级使用。

各资产页面形式：`https://polyhaven.com/a/资产标识`。

蒙古包为本项目既有程序模型；牛、羊是本项目既有连续表面模型，不是 UNDES 的实拍照片。远处旧马已隐藏，门口大胖橘的来源见下方 CC0 马模型说明。地形、湖泊、烟雾、雪、草叶与相机控制由本项目构建。太阳使用 HDRI 摄影素材，不再采用此前夸张的独立圆球。

## 既有材质与室内渲染

既有模型和纹理包含以下 Poly Haven CC0 资产：

- `wooden_bookshelf_worn`、`vintage_suitcase`、`wicker_basket_02`、`fishermans_hat`、`carved_wooden_elephant`。
- `wood_table_001`、`rough_linen`、`brown_leather`、`clay_floor_001`。

`felt-white.jpg` 由已有粗亚麻去色纹理降低对比、提高明度生成；保留微观法线。室内 `scene.webp` 和 `detail-*.webp` 已重新渲染。原来的高木书架和小象不再出现在当前图中；旧资产可能仍保留在存档中。

## 室内动物替换与新道具（2026-12-08）

直接下载并导入 Blender 的模型：

- Grab3D **Bay Horse**：`https://grab3d.com/models/animals/horse/`。文件 `https://grab3d.com/dl/horse/horse.glb`，731,120 个三角面；用于室内侧身马，未替换外景动物。
- Grab3D **Tabby Cat**：`https://grab3d.com/models/animals/cat/`。文件 `https://grab3d.com/dl/cat/cat.glb`，765,012 个三角面；狸花猫保留原贴图，橘猫为本项目制作的橘色 albedo 变体，调整大小和朝向。两只猫使用同一基础网格，不是两个不同来源的模型。
- 发布者在两个资产页及 `https://grab3d.com/license/` 声明 CC0 1.0，允许复制、修改、商用和分发。许可文本：`https://creativecommons.org/publicdomain/zero/1.0/`。网页和下载原件已留存于制作工作目录。发布者说明很多模型由 AI 草稿开始、经 Blender 修正；**没有将这些模型称为照片扫描资产**。
- 下载原件为静态资产，没有自带骨骼或动画。12 月 8 日版本只使用其离线渲染；本轮实时处理见下一节。

下载原件的 SHA-256：

```text
horse.glb  868b8bc116a63978af9933798fe5e676a1ed2bbad42a0945bcd2cf8c3b839991
cat.glb    1f6af2bf9d0cb49765c7fd681f9d94cef0f014ddb1a000a2cb5bcc8dd3a8140c
```

本项目重建的骑车人物木雕、卫衣、板鞋、煤油灯参考用户提供的图片。双格金属架已在本轮换成中古胡桃木书架。衣服仅提取轮廓、颜色和小贴片位置，没有复制参考图中的品牌文字。木雕为重新建模，不是原雕塑的扫描或精确复刻。参考图片本身没有作为场景平面贴片，也没有被混入摄影作品集。

## 实时室内动物与家具调整（2026-12-09）

- `assets/interior/horse-realtime.glb`：同一 CC0 马网格的减面版本，保留约 4 万三角面与 2K 贴图。
- `assets/interior/cat-realtime.glb`、`orange-realtime.glb`：同一 CC0 猫网格的减面、朝向标准化版本，各约 4.2 万三角面。毛色参考两只猫的照片，巴日为深色虎斑，两只后脚有白袜，没耳朵猫为全身橘色虎斑。
- 本项目在浏览器中建立每只动物的 17 关节骨架和连续蒙皮权重，程序生成两段腿部动作、颈部与尾部反馈。动作不是原资产附带的动画，也不是捕捉数据。
- `room-depth.glb` 是本次室内场景的无贴图简化几何，只写入深度，用来让家具正确遮挡动物；它不承担最终房间的材质显示。
- `scene.webp` 由修改后的 Blender 场景重新渲染：木书架、调整后的摆件比例、左前方啤酒罐树、移除皮包，且不含静态动物。
- 三维动物层与固定房间共用正交相机和裁切框。仍是固定观察角度，不把它描述成可自由旋转的完整实时室内。
- 未加入新的外部下载模型；这些衍生网格继续适用原发布者的 CC0 许可。

当前摄影作品集数据为空；不包含任何借用作品或虚构项目。

## 高窄书柜与收藏陈列（2026-12-09）

- 高窄四格胡桃木柜、两种即时成像相机、胶卷包装与胶卷、小蒙古包及马头琴摆件均为本项目制作的场景模型。没有使用新的第三方道具模型。
- 日本 LP 封套是原创图形与日文排版样稿，不是商业专辑封面的复制，也不表示用户拥有这些专辑。相机提取常见即时成像相机的轮廓特征，没有宣称精确复刻具体型号。
- 蒙文书封面使用 Noto Sans Mongolian 字体，经浏览器文字塑形后制作贴图，使用通用的「ᠮᠣᠩᠭᠣᠯ」字样，并非真实书名。字体来自 Noto 官方仓库 `https://github.com/notofonts/mongolian`，SIL Open Font License 1.1，许可副本见 `NOTO-MONGOLIAN-OFL.txt`。
- 房间图、物件局部图、热点和深度遮挡模型已同步重新生成。橘猫沿用同一 CC0 网格及 17 关节骨架，新增后躯坐低、前爪抬起、头部舔毛与擦脸的程序动作。

旧的 `exterior-*.webp` 和 `exterior-layout.js` 仅保留为旧版素材记录，新版三维首页不再读取它们。

## 程序与声音

### 门口小马与蒙古马鞍（2026-12-09）

- 门外「大胖橘」沿用此前的 Grab3D CC0 Bay Horse 衍生网格与本项目程序骨架，没有另换模型，也没有将橘猫重命名。骨架定义提取为内外景共用的 `src/pet-rig.js`。
- 小马与外景共享真实三维照明、阴影、相机和天气环境；其行走路线与脚掌高度适配湖岸地面。最新调整保留黄昏牛羊，移除远处重复马，让大胖橘在蒙古包旁的较小范围活动。
- 蒙古马鞍是本项目根据用户提供的照片重建的装饰模型，含高鞍桥、红木色座面、皮革裙片、银色装饰、绿边、红色珠饰与马镫；不宣称扫描复刻，也没有直接将参考照片铺在平面上。
- 两个绿色旅行箱从当前场景中隐藏；旧源文件和相应公开资产记录保留。摄影作品集仍为空，没有把新增场景资产作为 UNDES 的摄影作品。

### 咖啡器具与当前摆放（2026-12-09）

- 书柜左下的手冲壶、滤杯、滤纸、玻璃分享壶、电子秤、手摇磨豆机、咖啡豆袋及玻璃豆罐由本项目建模；金属、釉陶、玻璃、牛皮纸和咖啡豆为程序材质。没有使用新下载模型或照片贴片。
- 咖啡豆袋只使用通用文字，不对应真实咖啡品牌；这些道具不属于 UNDES 的摄影作品。
- 书柜整体侧转，树前移、LP 柜后移，马鞍移到书桌与衣架之间。图片、热点、详情图和遮挡几何同步更新，旧布局源文件保留。

Three.js：MIT，见 `THREE-LICENSE.txt`。图标和页面代码为本项目制作。音乐是用户点击后由浏览器生成的合成音，无商业录音或自动播放。

参考图片未被铺成网页背景，没有复制截图中的人物、头像、播放按钮或爱心。公共素材没有被冒充为 UNDES 的摄影作品。
# 2026-12-10 新增室内道具

- 银色复古唱机、黑色煤炉、紫色棒球帽、透明树蛙盒与青蛙为依照本轮用户参考图制作的可编辑三维网格，不是品牌 CAD、扫描模型或网页平面贴图。
- 帽子只重建紫色帽型与黑色文字，没有将参考自拍的人像放入网页；照片中的镜像字样已转为正常阅读方向。
- 树皮与树蛙皮肤纹理取自用户提供的 `IMG_8766.jpg` 局部，经裁切、调色后封装进模型。攀爬木使用项目已保存的 Poly Haven `fir_sapling` 材质，沿用下文的 CC0 记录。
- 新的唱机、书柜、树蛙详情图与室内加载预览来自本网页三维场景截图；不是摄影作品集内容。
- 树蛙活动是网页模拟，无外部传感器或真实动物健康数据。唱机沿用原创合成音，不含商业唱片录音。

# 当前补充：2026-12-10 · portfolio-r7

- `assets/portfolio/portrait.jpg`：用户本轮提供的个人照片，原图为 `9ae6c4df331e1dec04a8bda79afc53.JPG`，1080×1620；仅在本地项目的个人档案入口展示，未上传第三方。
- 大画幅构图参考用户提供的 `IMG_8773.jpg`：只参考中央取景框和两侧弧形卡片，未将截图或其中照片嵌入网站。
- `src/components/CardSwap.tsx`：用户提供的 Bencho Card swap 源码适配，© 2026 Lorenzo Cabra，MIT。已于 2026-12-10 核对 `https://bencho.dev/licence`、`https://bencho.dev/blocks/card-swap` 的 MIT 标注与免费组件目录。完整通知见 BENCHO-LICENSE.txt。保留说明注释，替换样例图片，映射既有色彩变量，并补充键盘与减少动态支持。
- React / React DOM 19.3.1：MIT，版权通知见 REACT-LICENSE.txt，生产代码本地打包。Three.js 沿用 0.187.0，没有另引 CDN 版本。
- 弧形画廊和悬挂轨道由本项目根据用户提供的交互规格实现，使用现有 UNDES 内容。不使用 Ringside 的马戏团作品、Maison Verrel 的服装素材或它们的商品资料。
- 新的待上传卡片与唱片导航封套均由界面代码绘制，明确标注待上传/非专辑封面，不是个人真实作品。无 AI 生成摄影替代品。

# 2026-12-10 · portfolio-r8 素材补充

- `assets/portfolio/portrait-cutout.png`：用户主动提供的已抠图全身人像，来源文件 `ElevenLabs_Background_removal.png`；426 × 920，含透明通道。原样复制，未重新生成人脸或服装，未对外上传。原始 `portrait.jpg` 保留。
- 唱片封套改为正方形原创导航图形，仍明确标注“非原版专辑封面”；没有增加外部图片或音频下载。
- 男装卫衣、短袖与长袖素材尚未制作或引入。用户同意备用图片处理，但本机未配置 API 密钥，因此没有发出图片生成请求、产生 API 费用或用虚构服装冒充品牌作品。

# 2026-12-10 · portfolio-r9 交互与许可

- CircularCarousel、FlexCarousel、DomeGallery、ProfileCard 来自用户指定的 React Bits JavaScript + CSS 组件，源代码通过官方 `https://reactbits.dev/r/组件名-JS-CSS` 注册表取回，保留组件实现并适配站点。Copyright (c) 2026 David Haz，MIT + Commons Clause，完整文本见 `REACT-BITS-LICENSE.md`。仅作为本网站的一部分使用，没有单独转售组件。
- 接入调整：画廊暂停与卸载清理、WebGL2 不可用时列表回退、减少动态支持、键盘/焦点与分层返回、DomeGallery 全部通用类名隔离、照片展开与反向返回生命周期修复。所有默认外部示例图片都被实际项目数据或明确的待上传卡位替代，运行时不会请求组件默认图片。
- 新增依赖：OGL 1.0.11、@use-gesture/react 10.3.1、@hugeicons/react 1.1.10、@hugeicons/core-free-icons 4.4.0，均本地打包。现有 React/ReactDOM/Three 版本不变。
- Record Wall 为针对现有五张收藏编写的交互，没有引入参考示例的虚构人物、44张唱片、价格、收藏年份或合成音频。唱片录音仍由原配置中的服务商试听地址播放。
- 个人详细页仅参考用户截图的灰白人像首屏、模块式排版和黑色下半页；使用用户既有透明人像，不复制参考中的人物、客户头像、业绩数字或品牌。装饰性镜头图形由 CSS 绘制，不作为摄影原作。
- R9 没有生成或导入新的摄影/猫咪照片；待上传内容明确标记。没有改写 Blender 或 GLB 模型。

# 上一版补充：2026-12-10 · interactions-r6

本节为 r6 的补充记录；较早版本中关于合成音、固定视角和旧入口的描述仅为历史，当前交互以 README 与 r9 说明为准。

- 啤酒瓶、透明杯、泡沫、炉门开口和内侧火光为本项目制作的三维几何。啤酒参考图仅用于观察瓶型和色彩，未直接贴进模型，也未复制参考照片中的商标。
- 五张唱片选择使用原创色块排版占位，不是真实专辑封面。真实专辑封面尚未提供。
- 官方音乐元数据于 2026-12-10 通过 Apple iTunes Search/Lookup API 核对。浏览器直接播放服务商的试听地址，未下载、打包或自行托管音频；不是完整歌曲，也不表示取得录音的再发行授权。
  - 踊ってばかりの国「世界が見たい」：`https://itunes.apple.com/lookup?id=1451933440&country=jp`
  - ゆらゆら帝国「ドックンドール」（3×3×3）：`https://itunes.apple.com/lookup?id=1405920040&country=jp`
  - Kikagaku Moyo「Nazo Nazo」（Masana Temples）：`https://itunes.apple.com/lookup?id=1437756643&country=jp`
  - Fishmans「LONG SEASON」（1996）：`https://itunes.apple.com/lookup?id=1416925644&country=jp`
  - SummerWhisper 夏语《夏日游记》：未匹配到可确认的官方源，不用其他作者的同名录音替代。
- 本版新增的 109 张作品与档案图片来自用户提供的七个文件夹，存放于 `assets/portfolio/` 对应目录。木雕作品集保留上木一 Kamiki Joe 署名。
- 大胖橘继续使用已有 CC0 衍生模型，本轮仅新增程序姿态与接地计算；树蛙沿用原模型，新增实际嘴部附着点与捕食时间线。


## R11 组件与生成效果（2026-12-10）

- CircularGallery、JellyRadio 与 ProfileCard 按用户在本轮完整提供的 React Bits JavaScript + CSS 源码适配；保留 React Bits 的许可通知，许可文本见 REACT-BITS-LICENSE.md。
- CircularGallery 使用本地作品/待上传卡位，不请求默认样例照片或外部字体。新增生命周期、错误列表回退及现有导航接口。
- JellyRadio 的 Motion 依赖固定为 12.23.26，由 pnpm-lock.yaml 锁定传递依赖。本地打包；Motion 相关通知见 MOTION-LICENSES.txt。
- 家具材质扫光、整组缩放、灯泡径向光晕为实时代码效果，不是下载素材。未改动模型文件或人像原图。

